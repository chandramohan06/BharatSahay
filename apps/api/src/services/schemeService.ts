import { Types } from 'mongoose';
import { SchemeModel, ISchemeDocument } from '../models/Scheme.model';
import { SchemeVersionModel, ISchemeVersionDocument } from '../models/SchemeVersion.model';
import { SourceModel } from '../models/Source.model';
import {
  CreateSchemeInput,
  UpdateSchemeInput,
  CreateSchemeVersionInput,
  SchemeQueryInput,
} from '@bharatsahay/validation';
import {
  SchemeStatus,
  SchemeVersionStatus,
  SourceStatus,
} from '@bharatsahay/shared';
import { NotFoundError, ValidationError, ConflictError } from '../errors/AppError';
import { validateSchemeStatusTransition, validateVersionStatusTransition } from '../utils/statusStateMachine';

export class SchemeService {
  /**
   * Create a new Scheme Draft
   */
  public static async createScheme(input: CreateSchemeInput): Promise<ISchemeDocument> {
    const existing = await SchemeModel.findOne({ schemeCode: input.schemeCode.toUpperCase() });
    if (existing) {
      throw new ConflictError(`Scheme with code '${input.schemeCode}' already exists.`);
    }

    // Verify official sources if provided
    if (input.officialSourceIds && input.officialSourceIds.length > 0) {
      const sources = await SourceModel.find({ sourceId: { $in: input.officialSourceIds } });
      if (sources.length !== input.officialSourceIds.length) {
        throw new ValidationError('One or more specified officialSourceIds do not exist');
      }
    }

    const scheme = await SchemeModel.create({
      ...input,
      schemeCode: input.schemeCode.toUpperCase(),
      status: SchemeStatus.DRAFT,
    });

    return scheme;
  }

  /**
   * Update Scheme Draft metadata
   */
  public static async updateScheme(id: string, input: UpdateSchemeInput): Promise<ISchemeDocument> {
    const scheme = await SchemeModel.findById(id);
    if (!scheme) {
      throw new NotFoundError(`Scheme with ID '${id}' not found`);
    }

    if (input.status && input.status !== scheme.status) {
      validateSchemeStatusTransition(scheme.status, input.status);
    }

    if (input.officialSourceIds && input.officialSourceIds.length > 0) {
      const sources = await SourceModel.find({ sourceId: { $in: input.officialSourceIds } });
      if (sources.length !== input.officialSourceIds.length) {
        throw new ValidationError('One or more specified officialSourceIds do not exist');
      }
    }

    Object.assign(scheme, input);
    await scheme.save();
    return scheme;
  }

  /**
   * Create a new version for a scheme
   */
  public static async createSchemeVersion(
    schemeId: string,
    input: CreateSchemeVersionInput,
    userId?: string
  ): Promise<ISchemeVersionDocument> {
    const scheme = await SchemeModel.findById(schemeId);
    if (!scheme) {
      throw new NotFoundError(`Scheme with ID '${schemeId}' not found`);
    }

    // Validate that official sources exist and are verified
    const sourceIds = input.officialSources.map((s) => s.sourceId);
    const verifiedSources = await SourceModel.find({
      sourceId: { $in: sourceIds },
      status: SourceStatus.VERIFIED_OFFICIAL,
    });

    if (verifiedSources.length === 0) {
      throw new ValidationError('Scheme version must reference at least one VERIFIED_OFFICIAL source');
    }

    // Auto-calculate version number if not provided
    const lastVersion = await SchemeVersionModel.findOne({ schemeId }).sort({ versionNumber: -1 });
    const versionNumber = input.versionNumber || (lastVersion ? lastVersion.versionNumber + 1 : 1);

    const version = await SchemeVersionModel.create({
      schemeId: scheme._id,
      versionNumber,
      effectiveFrom: input.effectiveFrom ? new Date(input.effectiveFrom) : undefined,
      effectiveTo: input.effectiveTo ? new Date(input.effectiveTo) : undefined,
      changeSummary: input.changeSummary,
      eligibility: input.eligibility,
      benefits: input.benefits,
      requiredDocuments: input.requiredDocuments,
      applicationProcess: input.applicationProcess,
      officialSources: input.officialSources,
      sourceSnapshot: input.sourceSnapshot,
      createdBy: userId ? new Types.ObjectId(userId) : undefined,
      status: SchemeVersionStatus.DRAFT,
    });

    // Link source IDs to scheme
    const sourceIdSet = new Set([...scheme.officialSourceIds, ...sourceIds]);
    scheme.officialSourceIds = Array.from(sourceIdSet);
    if (!scheme.currentVersionId) {
      scheme.currentVersionId = version._id as Types.ObjectId;
    }
    await scheme.save();

    return version;
  }

  /**
   * Submit scheme / version for review
   */
  public static async submitVersionForReview(schemeId: string, versionId: string): Promise<ISchemeVersionDocument> {
    const version = await SchemeVersionModel.findOne({ _id: versionId, schemeId });
    if (!version) {
      throw new NotFoundError(`Scheme version with ID '${versionId}' not found`);
    }

    validateVersionStatusTransition(version.status, SchemeVersionStatus.REVIEW);
    version.status = SchemeVersionStatus.REVIEW;
    await version.save();

    const scheme = await SchemeModel.findById(schemeId);
    if (scheme && scheme.status === SchemeStatus.DRAFT) {
      scheme.status = SchemeStatus.UNDER_REVIEW;
      await scheme.save();
    }

    return version;
  }

  /**
   * Approve a scheme version
   */
  public static async approveVersion(
    schemeId: string,
    versionId: string,
    approvedByUserId?: string
  ): Promise<ISchemeVersionDocument> {
    const version = await SchemeVersionModel.findOne({ _id: versionId, schemeId });
    if (!version) {
      throw new NotFoundError(`Scheme version with ID '${versionId}' not found`);
    }

    validateVersionStatusTransition(version.status, SchemeVersionStatus.APPROVED);

    // Supersede previously approved version for this scheme
    await SchemeVersionModel.updateMany(
      { schemeId, status: SchemeVersionStatus.APPROVED, _id: { $ne: version._id } },
      { status: SchemeVersionStatus.SUPERSEDED }
    );

    version.status = SchemeVersionStatus.APPROVED;
    version.approvedBy = approvedByUserId ? new Types.ObjectId(approvedByUserId) : undefined;
    version.approvedAt = new Date();
    await version.save();

    const scheme = await SchemeModel.findById(schemeId);
    if (scheme) {
      scheme.currentVersionId = version._id as Types.ObjectId;
      if (scheme.status === SchemeStatus.UNDER_REVIEW) {
        scheme.status = SchemeStatus.APPROVED;
      }
      await scheme.save();
    }

    return version;
  }

  /**
   * Publish a scheme (CRITICAL RULE: requires approved version & verified source)
   */
  public static async publishScheme(schemeId: string): Promise<ISchemeDocument> {
    const scheme = await SchemeModel.findById(schemeId);
    if (!scheme) {
      throw new NotFoundError(`Scheme with ID '${schemeId}' not found`);
    }

    if (!scheme.currentVersionId) {
      throw new ValidationError('Cannot publish scheme: Scheme has no active version');
    }

    const version = await SchemeVersionModel.findById(scheme.currentVersionId);
    if (!version || version.status !== SchemeVersionStatus.APPROVED) {
      throw new ValidationError(
        `Cannot publish scheme '${scheme.name}': Current version must be in APPROVED status (currently '${version?.status || 'NONE'}')`
      );
    }

    if (!version.officialSources || version.officialSources.length === 0) {
      throw new ValidationError(`Cannot publish scheme '${scheme.name}': Version has no official source references`);
    }

    // Check that at least one official source is VERIFIED_OFFICIAL
    const sourceIds = version.officialSources.map((s) => s.sourceId);
    const verifiedSources = await SourceModel.find({
      sourceId: { $in: sourceIds },
      status: SourceStatus.VERIFIED_OFFICIAL,
    });

    if (verifiedSources.length === 0) {
      throw new ValidationError(`Cannot publish scheme '${scheme.name}': At least one referenced source must be VERIFIED_OFFICIAL`);
    }

    validateSchemeStatusTransition(scheme.status, SchemeStatus.PUBLISHED);
    scheme.status = SchemeStatus.PUBLISHED;
    scheme.publishedAt = new Date();
    await scheme.save();

    return scheme;
  }

  /**
   * Archive a scheme
   */
  public static async archiveScheme(schemeId: string): Promise<ISchemeDocument> {
    const scheme = await SchemeModel.findById(schemeId);
    if (!scheme) {
      throw new NotFoundError(`Scheme with ID '${schemeId}' not found`);
    }

    validateSchemeStatusTransition(scheme.status, SchemeStatus.ARCHIVED);
    scheme.status = SchemeStatus.ARCHIVED;
    await scheme.save();

    return scheme;
  }

  /**
   * Query schemes (supports Admin and Public Citizen queries)
   */
  public static async querySchemes(query: SchemeQueryInput, isPublicOnly = true) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    if (isPublicOnly) {
      filter.status = SchemeStatus.PUBLISHED;
    } else if (query.status) {
      filter.status = query.status;
    }

    if (query.state) {
      filter.state = { $regex: new RegExp(query.state, 'i') };
    }
    if (query.category) {
      filter.category = { $regex: new RegExp(query.category, 'i') };
    }
    if (query.level) {
      filter.level = query.level;
    }
    if (query.language) {
      filter.languages = query.language;
    }
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { schemeCode: { $regex: query.search, $options: 'i' } },
        { ministry: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [total, schemes] = await Promise.all([
      SchemeModel.countDocuments(filter),
      SchemeModel.find(filter)
        .populate('currentVersionId')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    return {
      schemes,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }
}
