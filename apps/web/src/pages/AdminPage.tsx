import React, { useState, useEffect } from 'react';
import { useAuth } from '../app/providers/AuthProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { schemeService } from '../services/schemeService';
import {
  IScheme,
  ISource,
  ISchemeDocument,
  IIngestionJob,
  IAuditLog,
  ISchemeVersion,
  SchemeStatus,
  SchemeVersionStatus,
  SourceStatus,
  SourceType,
  SchemeLevel,
  BenefitType,
} from '@bharatsahay/shared';
import {
  ShieldCheck,
  Database,
  Activity,
  Plus,
  CheckCircle,
  Layers,
  FileText,
  Terminal,
  History,
  AlertCircle,
  ExternalLink,
  CheckSquare,
  Edit,
  Eye,
  FilePlus,
  Send,
  Upload,
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'schemes' | 'review' | 'sources' | 'documents' | 'jobs' | 'audit'>('overview');

  const [schemes, setSchemes] = useState<IScheme[]>([]);
  const [sources, setSources] = useState<ISource[]>([]);
  const [documents, setDocuments] = useState<ISchemeDocument[]>([]);
  const [jobs, setJobs] = useState<IIngestionJob[]>([]);
  const [auditLogs, setAuditLogs] = useState<IAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modal States
  const [showSchemeModal, setShowSchemeModal] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [showIngestModal, setShowIngestModal] = useState(false);
  const [showEditSchemeModal, setShowEditSchemeModal] = useState(false);
  const [showVersionsModal, setShowVersionsModal] = useState(false);
  const [showCreateVersionModal, setShowCreateVersionModal] = useState(false);

  // Selected Data for Details / Modals
  const [editingScheme, setEditingScheme] = useState<IScheme | null>(null);
  const [selectedSchemeDetail, setSelectedSchemeDetail] = useState<(IScheme & { versions: ISchemeVersion[] }) | null>(null);

  // Form States
  const [newScheme, setNewScheme] = useState({
    schemeCode: '',
    name: '',
    shortName: '',
    description: '',
    ministry: '',
    department: '',
    level: SchemeLevel.CENTRAL,
    category: 'Agriculture',
    benefitSummary: '',
  });

  const [editSchemeForm, setEditSchemeForm] = useState({
    name: '',
    shortName: '',
    description: '',
    ministry: '',
    department: '',
    category: '',
    benefitSummary: '',
  });

  const [newSource, setNewSource] = useState({
    name: '',
    organization: '',
    department: '',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: '',
    description: '',
  });

  const [ingestData, setIngestData] = useState({
    schemeId: '',
    sourceId: '',
    title: '',
    officialUrl: '',
    rawContent: '',
  });

  const [newVersionForm, setNewVersionForm] = useState({
    sourceId: '',
    sourceUrl: '',
    changeSummary: 'Initial version creation with verified eligibility and benefits',
    minAge: 18,
    maxAge: 70,
    benefitType: BenefitType.FINANCIAL_ASSISTANCE,
    benefitDescription: 'Direct financial assistance under official scheme guidelines',
    benefitAmount: 6000,
    documentName: 'Aadhaar Card',
    documentDescription: 'Identity and residency verification proof',
    applicationStep: 'Apply online through the verified official portal',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [schemesData, sourcesData, docsData, jobsData, logsData] = await Promise.all([
        schemeService.getAdminSchemes(),
        schemeService.getAdminSources(),
        schemeService.getAdminDocuments(),
        schemeService.getIngestionJobs(),
        schemeService.getAuditLogs(),
      ]);
      setSchemes(schemesData);
      setSources(sourcesData);
      setDocuments(docsData);
      setJobs(jobsData);
      setAuditLogs(logsData);
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await schemeService.createSchemeDraft(newScheme);
      setMessage({ text: `Scheme draft '${newScheme.schemeCode}' created successfully`, type: 'success' });
      setShowSchemeModal(false);
      setNewScheme({
        schemeCode: '',
        name: '',
        shortName: '',
        description: '',
        ministry: '',
        department: '',
        level: SchemeLevel.CENTRAL,
        category: 'Agriculture',
        benefitSummary: '',
      });
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to create scheme draft', type: 'error' });
    }
  };

  const handleOpenEditScheme = (scheme: IScheme) => {
    setEditingScheme(scheme);
    setEditSchemeForm({
      name: scheme.name,
      shortName: scheme.shortName || '',
      description: scheme.description,
      ministry: scheme.ministry,
      department: scheme.department || '',
      category: scheme.category,
      benefitSummary: scheme.benefitSummary,
    });
    setShowEditSchemeModal(true);
  };

  const handleUpdateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScheme) return;
    try {
      await schemeService.updateScheme(editingScheme.id, editSchemeForm);
      setMessage({ text: `Scheme '${editingScheme.name}' updated successfully`, type: 'success' });
      setShowEditSchemeModal(false);
      setEditingScheme(null);
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to update scheme', type: 'error' });
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await schemeService.createSource(newSource);
      setMessage({ text: `Source '${newSource.name}' registered successfully`, type: 'success' });
      setShowSourceModal(false);
      setNewSource({
        name: '',
        organization: '',
        department: '',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: '',
        description: '',
      });
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to create source', type: 'error' });
    }
  };

  const handleVerifySource = async (sourceId: string) => {
    try {
      await schemeService.verifySource(sourceId);
      setMessage({ text: `Source '${sourceId}' status updated to VERIFIED_OFFICIAL`, type: 'success' });
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to verify source', type: 'error' });
    }
  };

  const handlePublishScheme = async (schemeId: string) => {
    try {
      await schemeService.publishScheme(schemeId);
      setMessage({ text: 'Scheme published successfully', type: 'success' });
      loadData();
      if (selectedSchemeDetail) {
        handleViewSchemeVersions(schemeId);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to publish scheme', type: 'error' });
    }
  };

  const handleArchiveScheme = async (schemeId: string) => {
    try {
      await schemeService.archiveScheme(schemeId);
      setMessage({ text: 'Scheme archived successfully', type: 'success' });
      loadData();
      if (selectedSchemeDetail) {
        handleViewSchemeVersions(schemeId);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to archive scheme', type: 'error' });
    }
  };

  const handleIngestDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        sourceId: ingestData.sourceId,
        title: ingestData.title,
        officialUrl: ingestData.officialUrl,
        rawContent: ingestData.rawContent,
      };
      if (ingestData.schemeId) {
        payload.schemeId = ingestData.schemeId;
      }

      const result = await schemeService.ingestDocument(payload);
      setMessage({
        text: result.isDuplicate
          ? 'Duplicate document detected (content hash identical). Skipped creating duplicate.'
          : 'Document ingested successfully and linked with SHA-256 hash.',
        type: 'success',
      });
      setShowIngestModal(false);
      setIngestData({ schemeId: '', sourceId: '', title: '', officialUrl: '', rawContent: '' });
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to ingest document', type: 'error' });
    }
  };

  const handleViewSchemeVersions = async (schemeId: string) => {
    try {
      const detail = await schemeService.getAdminSchemeById(schemeId);
      setSelectedSchemeDetail(detail);
      setShowVersionsModal(true);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to load scheme versions', type: 'error' });
    }
  };

  const handleOpenCreateVersion = (scheme: IScheme) => {
    const defaultSource = sources.find((s) => s.status === SourceStatus.VERIFIED_OFFICIAL) || sources[0];
    setNewVersionForm({
      sourceId: defaultSource?.sourceId || '',
      sourceUrl: defaultSource?.officialUrl || '',
      changeSummary: 'New version specification with updated criteria',
      minAge: 18,
      maxAge: 70,
      benefitType: BenefitType.FINANCIAL_ASSISTANCE,
      benefitDescription: 'Financial subsidy/grant provided under verified guidelines',
      benefitAmount: 5000,
      documentName: 'Aadhaar Card',
      documentDescription: 'Identity and residency verification proof',
      applicationStep: 'Apply online via official portal',
    });
    setSelectedSchemeDetail((prev) => (prev && prev.id === scheme.id ? prev : ({ ...scheme, versions: [] } as any)));
    setShowCreateVersionModal(true);
  };

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchemeDetail) return;
    try {
      const payload = {
        schemeId: selectedSchemeDetail.id,
        changeSummary: newVersionForm.changeSummary,
        eligibility: {
          minAge: Number(newVersionForm.minAge),
          maxAge: Number(newVersionForm.maxAge),
        },
        benefits: [
          {
            benefitType: newVersionForm.benefitType,
            description: newVersionForm.benefitDescription,
            amount: Number(newVersionForm.benefitAmount),
          },
        ],
        requiredDocuments: [
          {
            documentName: newVersionForm.documentName,
            description: newVersionForm.documentDescription,
            mandatory: true,
          },
        ],
        applicationProcess: [newVersionForm.applicationStep],
        officialSources: [
          {
            sourceId: newVersionForm.sourceId,
            sourceUrl: newVersionForm.sourceUrl,
            retrievedAt: new Date().toISOString(),
          },
        ],
      };

      await schemeService.createSchemeVersion(selectedSchemeDetail.id, payload);
      setMessage({ text: 'Scheme version created successfully', type: 'success' });
      setShowCreateVersionModal(false);
      handleViewSchemeVersions(selectedSchemeDetail.id);
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to create scheme version', type: 'error' });
    }
  };

  const handleSubmitVersionForReview = async (schemeId: string, versionId: string) => {
    try {
      await schemeService.submitVersionForReview(schemeId, versionId);
      setMessage({ text: 'Version submitted for review successfully', type: 'success' });
      handleViewSchemeVersions(schemeId);
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to submit version for review', type: 'error' });
    }
  };

  const handleApproveVersion = async (schemeId: string, versionId: string) => {
    try {
      await schemeService.approveVersion(schemeId, versionId);
      setMessage({ text: 'Version approved successfully', type: 'success' });
      handleViewSchemeVersions(schemeId);
      loadData();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to approve version', type: 'error' });
    }
  };

  const handleAttachDocumentForScheme = (scheme: IScheme) => {
    const verifiedSource = sources.find((s) => s.status === SourceStatus.VERIFIED_OFFICIAL) || sources[0];
    setIngestData({
      schemeId: scheme.id,
      sourceId: verifiedSource?.sourceId || '',
      title: `${scheme.name} - Official Guidelines`,
      officialUrl: verifiedSource?.officialUrl || '',
      rawContent: '',
    });
    setShowIngestModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case SchemeStatus.PUBLISHED:
      case SourceStatus.VERIFIED_OFFICIAL:
      case SchemeVersionStatus.APPROVED:
        return <Badge variant="green">{status}</Badge>;
      case SchemeStatus.UNDER_REVIEW:
      case SchemeVersionStatus.REVIEW:
        return <Badge variant="amber">{status}</Badge>;
      case SchemeStatus.APPROVED:
        return <Badge variant="blue">{status}</Badge>;
      case SchemeStatus.ARCHIVED:
      case SourceStatus.DISABLED:
      case SchemeVersionStatus.SUPERSEDED:
        return <Badge variant="slate">{status}</Badge>;
      default:
        return <Badge variant="purple">{status}</Badge>;
    }
  };

  const reviewQueueSchemes = schemes.filter(
    (s) => s.status === SchemeStatus.UNDER_REVIEW || s.status === SchemeStatus.DRAFT || s.status === SchemeStatus.APPROVED
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-purple-400" />
            <Badge variant="purple" className="bg-purple-950 text-purple-300 border-purple-800">
              Administrator Console
            </Badge>
          </div>
          <h1 className="text-3xl font-bold">BharatSahay Knowledge Base & Data Engine</h1>
          <p className="text-slate-400 mt-1 text-sm">Authenticated Admin: {user?.email}</p>
        </div>

        <div className="flex items-center space-x-3">
          <Button variant="outline" className="text-white border-slate-700 hover:bg-slate-800" onClick={loadData} disabled={isLoading}>
            {isLoading ? 'Refreshing...' : 'Refresh Engine'}
          </Button>
          <Button variant="primary" onClick={() => setShowSchemeModal(true)}>
            <Plus className="w-4 h-4 mr-1" /> Create Draft Scheme
          </Button>
        </div>
      </div>

      {/* Action Notification Banner */}
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span className="text-sm font-medium">{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-xs underline font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="border-b border-slate-200 flex space-x-8 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'schemes', label: `Schemes (${schemes.length})`, icon: Layers },
          { id: 'review', label: `Review Queue (${reviewQueueSchemes.length})`, icon: CheckSquare },
          { id: 'sources', label: `Official Sources (${sources.length})`, icon: Database },
          { id: 'documents', label: `Documents (${documents.length})`, icon: FileText },
          { id: 'jobs', label: `Ingestion Jobs (${jobs.length})`, icon: Terminal },
          { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 whitespace-nowrap transition-colors ${
                isActive ? 'border-blue-600 text-blue-600 font-bold' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Published Schemes</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {schemes.filter((s) => s.status === SchemeStatus.PUBLISHED).length} / {schemes.length}
                  </p>
                </div>
                <Layers className="w-7 h-7 text-emerald-500" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Verified Sources</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {sources.filter((s) => s.status === SourceStatus.VERIFIED_OFFICIAL).length} / {sources.length}
                  </p>
                </div>
                <Database className="w-7 h-7 text-purple-500" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Review Queue Pending</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {schemes.filter((s) => s.status === SchemeStatus.UNDER_REVIEW).length}
                  </p>
                </div>
                <CheckSquare className="w-7 h-7 text-amber-500" />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Audit Events</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{auditLogs.length}</p>
                </div>
                <History className="w-7 h-7 text-blue-500" />
              </div>
            </Card>
          </div>

          <Card title="Source Provenance Pipeline Status">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <p className="text-sm text-slate-700">
                Phase 2 Knowledge Base enforces strictly traceable source provenance. No schemes can be published without an approved version and verified official source reference.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setShowSourceModal(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Register Official Source
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowIngestModal(true)}>
                  <FileText className="w-3.5 h-3.5 mr-1" /> Ingest Document Snapshot
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: SCHEMES */}
      {activeTab === 'schemes' && (
        <Card title="Government Schemes Catalog">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Scheme Name</th>
                  <th className="py-3 px-4">Ministry</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {schemes.map((s) => (
                  <tr key={s.id || s.schemeCode} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900">{s.schemeCode}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{s.name}</div>
                      {s.shortName && <div className="text-xs text-slate-400 font-normal">({s.shortName})</div>}
                    </td>
                    <td className="py-3 px-4 text-xs">{s.ministry}</td>
                    <td className="py-3 px-4 text-xs">{s.category}</td>
                    <td className="py-3 px-4">{getStatusBadge(s.status)}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => handleViewSchemeVersions(s.id)} title="View & Manage Versions">
                        <Eye className="w-3.5 h-3.5 mr-1" /> Versions
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleOpenEditScheme(s)} title="Edit Scheme Metadata">
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleAttachDocumentForScheme(s)} title="Attach Document Snapshot">
                        <Upload className="w-3.5 h-3.5" />
                      </Button>
                      {s.status === SchemeStatus.APPROVED && (
                        <Button size="sm" variant="primary" onClick={() => handlePublishScheme(s.id)}>
                          Publish
                        </Button>
                      )}
                      {s.status === SchemeStatus.PUBLISHED && (
                        <Button size="sm" variant="outline" onClick={() => handleArchiveScheme(s.id)}>
                          Archive
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {schemes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No schemes created yet. Click 'Create Draft Scheme' to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: REVIEW QUEUE */}
      {activeTab === 'review' && (
        <Card title="Scheme Review & Approval Queue">
          <div className="mb-4 text-sm text-slate-600">
            Review governance pipeline: Schemes progress through <span className="font-semibold">DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED</span>.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Scheme Code</th>
                  <th className="py-3 px-4">Scheme Name</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4">Sources Verified</th>
                  <th className="py-3 px-4 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reviewQueueSchemes.map((s) => (
                  <tr key={s.id || s.schemeCode} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900">{s.schemeCode}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{s.name}</td>
                    <td className="py-3 px-4">{getStatusBadge(s.status)}</td>
                    <td className="py-3 px-4 text-xs">
                      {s.officialSourceIds && s.officialSourceIds.length > 0 ? (
                        <span className="text-emerald-700 font-medium">{s.officialSourceIds.length} source(s) linked</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Pending source link</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => handleViewSchemeVersions(s.id)}>
                        Inspect Versions
                      </Button>
                      {s.status === SchemeStatus.APPROVED && (
                        <Button size="sm" variant="primary" onClick={() => handlePublishScheme(s.id)}>
                          Publish to Public
                        </Button>
                      )}
                      {s.status !== SchemeStatus.ARCHIVED && (
                        <Button size="sm" variant="outline" onClick={() => handleArchiveScheme(s.id)}>
                          Archive
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {reviewQueueSchemes.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      All schemes are currently published or archived. Review queue is empty!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: SOURCES */}
      {activeTab === 'sources' && (
        <Card title="Official Government Source Registry">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-slate-600">Verified official government sources for scheme data integrity.</p>
            <Button size="sm" onClick={() => setShowSourceModal(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Source
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Source ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Official URL</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sources.map((src) => (
                  <tr key={src.id || src.sourceId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900">{src.sourceId}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{src.name}</td>
                    <td className="py-3 px-4 text-xs">{src.organization}</td>
                    <td className="py-3 px-4 text-xs">
                      <a href={src.officialUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center">
                        {src.officialUrl} <ExternalLink className="w-3 h-3 ml-1" />
                      </a>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(src.status)}</td>
                    <td className="py-3 px-4 text-right">
                      {src.status !== SourceStatus.VERIFIED_OFFICIAL && (
                        <Button size="sm" variant="outline" onClick={() => handleVerifySource(src.sourceId)}>
                          Verify Official
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 5: DOCUMENTS */}
      {activeTab === 'documents' && (
        <Card title="Ingested Scheme Documents & Snapshots">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-slate-600">Document snapshots stored with SHA-256 content hashes for idempotency.</p>
            <Button size="sm" onClick={() => setShowIngestModal(true)}>
              <Plus className="w-4 h-4 mr-1" /> Ingest Document
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Source ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Content SHA-256 Hash</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900">{doc.title}</td>
                    <td className="py-3 px-4 font-mono text-xs">{doc.sourceId}</td>
                    <td className="py-3 px-4 text-xs font-semibold">{doc.documentType}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{doc.contentHash?.substring(0, 16)}...</td>
                    <td className="py-3 px-4">
                      <Badge variant="green">{doc.processingStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 6: INGESTION JOBS */}
      {activeTab === 'jobs' && (
        <Card title="Ingestion Job Logs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Job ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Processed</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4">Skipped</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {jobs.map((job) => (
                  <tr key={job.id || job.jobId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900">{job.jobId}</td>
                    <td className="py-3 px-4 font-semibold text-xs">{job.type}</td>
                    <td className="py-3 px-4">
                      <Badge variant="blue">{job.status}</Badge>
                    </td>
                    <td className="py-3 px-4">{job.recordsProcessed}</td>
                    <td className="py-3 px-4">{job.recordsCreated}</td>
                    <td className="py-3 px-4 text-slate-500">{job.recordsSkipped}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 7: AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <Card title="Security Audit Logs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Entity ID</th>
                  <th className="py-3 px-4">User Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs text-slate-500">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="py-3 px-4 font-semibold text-xs text-blue-700">{log.action}</td>
                    <td className="py-3 px-4 text-xs">{log.entityType}</td>
                    <td className="py-3 px-4 font-mono text-xs">{log.entityId}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{log.userEmail || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* MODAL: CREATE SCHEME DRAFT */}
      {showSchemeModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-900">Create New Scheme Draft</h3>
            <form onSubmit={handleCreateScheme} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Scheme Code (Unique)</label>
                <input
                  type="text"
                  required
                  placeholder="SCHEME_XYZ"
                  className="w-full p-2 border rounded-lg text-sm mt-1 uppercase"
                  value={newScheme.schemeCode}
                  onChange={(e) => setNewScheme({ ...newScheme, schemeCode: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Scheme Name</label>
                <input
                  type="text"
                  required
                  placeholder="Full Official Scheme Name"
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newScheme.name}
                  onChange={(e) => setNewScheme({ ...newScheme, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-700">Ministry</label>
                  <input
                    type="text"
                    required
                    placeholder="Ministry Name"
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={newScheme.ministry}
                    onChange={(e) => setNewScheme({ ...newScheme, ministry: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Category</label>
                  <input
                    type="text"
                    required
                    placeholder="Agriculture, Pension..."
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={newScheme.category}
                    onChange={(e) => setNewScheme({ ...newScheme, category: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea
                  required
                  rows={2}
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newScheme.description}
                  onChange={(e) => setNewScheme({ ...newScheme, description: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Benefit Summary</label>
                <input
                  type="text"
                  required
                  placeholder="Brief summary of financial/other benefit"
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newScheme.benefitSummary}
                  onChange={(e) => setNewScheme({ ...newScheme, benefitSummary: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowSchemeModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Draft
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT SCHEME */}
      {showEditSchemeModal && editingScheme && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-900">Edit Scheme: {editingScheme.schemeCode}</h3>
            <form onSubmit={handleUpdateScheme} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Scheme Name</label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={editSchemeForm.name}
                  onChange={(e) => setEditSchemeForm({ ...editSchemeForm, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-700">Ministry</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={editSchemeForm.ministry}
                    onChange={(e) => setEditSchemeForm({ ...editSchemeForm, ministry: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Category</label>
                  <input
                    type="text"
                    required
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={editSchemeForm.category}
                    onChange={(e) => setEditSchemeForm({ ...editSchemeForm, category: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Description</label>
                <textarea
                  required
                  rows={3}
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={editSchemeForm.description}
                  onChange={(e) => setEditSchemeForm({ ...editSchemeForm, description: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Benefit Summary</label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={editSchemeForm.benefitSummary}
                  onChange={(e) => setEditSchemeForm({ ...editSchemeForm, benefitSummary: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowEditSchemeModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Update Scheme
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SCHEME VERSIONS MANAGEMENT */}
      {showVersionsModal && selectedSchemeDetail && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-3xl w-full max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs px-2 py-0.5 bg-slate-100 rounded font-bold">{selectedSchemeDetail.schemeCode}</span>
                  {getStatusBadge(selectedSchemeDetail.status)}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedSchemeDetail.name}</h3>
                <p className="text-xs text-slate-500">{selectedSchemeDetail.ministry} • {selectedSchemeDetail.category}</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => handleOpenCreateVersion(selectedSchemeDetail)}>
                <FilePlus className="w-4 h-4 mr-1" /> New Version
              </Button>
            </div>

            <div className="space-y-3 pt-2">
              <h4 className="text-sm font-semibold text-slate-800">Version History & State</h4>
              {selectedSchemeDetail.versions && selectedSchemeDetail.versions.length > 0 ? (
                <div className="space-y-3">
                  {selectedSchemeDetail.versions.map((ver) => (
                    <div key={ver.id} className="p-4 border rounded-xl bg-slate-50 space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-sm text-slate-900">Version {ver.versionNumber}</span>
                          {getStatusBadge(ver.status)}
                        </div>
                        <div className="space-x-2">
                          {ver.status === SchemeVersionStatus.DRAFT && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSubmitVersionForReview(selectedSchemeDetail.id, ver.id)}
                            >
                              <Send className="w-3.5 h-3.5 mr-1" /> Submit for Review
                            </Button>
                          )}
                          {ver.status === SchemeVersionStatus.REVIEW && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleApproveVersion(selectedSchemeDetail.id, ver.id)}
                            >
                              <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve Version
                            </Button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600">{ver.changeSummary || 'No change summary recorded'}</p>

                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-1">
                        <div>
                          <span className="font-semibold text-slate-700">Eligibility:</span> Age {ver.eligibility?.minAge || 0} - {ver.eligibility?.maxAge || 100}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700">Benefits:</span> {ver.benefits?.length || 0} benefit item(s)
                        </div>
                        <div className="col-span-2">
                          <span className="font-semibold text-slate-700">Official Sources:</span>{' '}
                          {ver.officialSources?.map((s) => s.sourceId).join(', ') || 'None'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl">
                  No versions defined yet. Create Version 1 to enable review and publishing.
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setShowVersionsModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE VERSION */}
      {showCreateVersionModal && selectedSchemeDetail && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-900">Define New Version: {selectedSchemeDetail.name}</h3>
            <form onSubmit={handleCreateVersion} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Official Verified Source</label>
                <select
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newVersionForm.sourceId}
                  onChange={(e) => {
                    const src = sources.find((s) => s.sourceId === e.target.value);
                    setNewVersionForm({
                      ...newVersionForm,
                      sourceId: e.target.value,
                      sourceUrl: src?.officialUrl || newVersionForm.sourceUrl,
                    });
                  }}
                >
                  <option value="">Select Verified Official Source</option>
                  {sources.map((s) => (
                    <option key={s.sourceId} value={s.sourceId}>
                      {s.name} ({s.sourceId}) - {s.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Source URL</label>
                <input
                  type="url"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newVersionForm.sourceUrl}
                  onChange={(e) => setNewVersionForm({ ...newVersionForm, sourceUrl: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-700">Min Age</label>
                  <input
                    type="number"
                    required
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={newVersionForm.minAge}
                    onChange={(e) => setNewVersionForm({ ...newVersionForm, minAge: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700">Max Age</label>
                  <input
                    type="number"
                    required
                    className="w-full p-2 border rounded-lg text-sm mt-1"
                    value={newVersionForm.maxAge}
                    onChange={(e) => setNewVersionForm({ ...newVersionForm, maxAge: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Benefit Description</label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newVersionForm.benefitDescription}
                  onChange={(e) => setNewVersionForm({ ...newVersionForm, benefitDescription: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Required Document Name</label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newVersionForm.documentName}
                  onChange={(e) => setNewVersionForm({ ...newVersionForm, documentName: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Change Summary</label>
                <input
                  type="text"
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newVersionForm.changeSummary}
                  onChange={(e) => setNewVersionForm({ ...newVersionForm, changeSummary: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateVersionModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Version
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER SOURCE */}
      {showSourceModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-900">Register Official Source</h3>
            <form onSubmit={handleCreateSource} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Source Name</label>
                <input
                  type="text"
                  required
                  placeholder="Official Portal Name"
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newSource.name}
                  onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Organization</label>
                <input
                  type="text"
                  required
                  placeholder="Government Department / Ministry"
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newSource.organization}
                  onChange={(e) => setNewSource({ ...newSource, organization: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Official URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={newSource.officialUrl}
                  onChange={(e) => setNewSource({ ...newSource, officialUrl: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowSourceModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Register Source
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INGEST DOCUMENT */}
      {showIngestModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-900">Ingest Document Snapshot</h3>
            <form onSubmit={handleIngestDocument} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-700">Source ID</label>
                <select
                  required
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={ingestData.sourceId}
                  onChange={(e) => {
                    const src = sources.find((s) => s.sourceId === e.target.value);
                    setIngestData({
                      ...ingestData,
                      sourceId: e.target.value,
                      officialUrl: src?.officialUrl || ingestData.officialUrl,
                    });
                  }}
                >
                  <option value="">Select Verified Source</option>
                  {sources.map((s) => (
                    <option key={s.sourceId} value={s.sourceId}>
                      {s.name} ({s.sourceId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="Document Name / Notification Title"
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={ingestData.title}
                  onChange={(e) => setIngestData({ ...ingestData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Official URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  className="w-full p-2 border rounded-lg text-sm mt-1"
                  value={ingestData.officialUrl}
                  onChange={(e) => setIngestData({ ...ingestData, officialUrl: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">Raw Document Text</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Extracted document body text..."
                  className="w-full p-2 border rounded-lg text-sm mt-1 font-mono text-xs"
                  value={ingestData.rawContent}
                  onChange={(e) => setIngestData({ ...ingestData, rawContent: e.target.value })}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowIngestModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Ingest & Hash
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
