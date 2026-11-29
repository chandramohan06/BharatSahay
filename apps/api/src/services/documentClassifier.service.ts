import { CitizenDocumentType, IDocumentClassification } from '@bharatsahay/shared';

export class DocumentClassifierService {
  /**
   * Classifies document type from OCR text and metadata with confidence scoring.
   */
  public classifyDocument(ocrText: string, metadata?: { originalFileName?: string }): IDocumentClassification {
    const text = ocrText || '';
    const textLower = text.toLowerCase();
    const fileName = (metadata?.originalFileName || '').toLowerCase();
    const combined = `${fileName} ${textLower}`;

    const extractedTextAvailability = text.trim().length > 0;

    // Detect language
    const hasHindi = /[\u0900-\u097F]/.test(text);
    const hasEnglish = /[a-zA-Z]/.test(text);
    let detectedLanguage = 'en';
    if (hasHindi && hasEnglish) detectedLanguage = 'mixed';
    else if (hasHindi) detectedLanguage = 'hi';

    if (!extractedTextAvailability) {
      return {
        documentType: CitizenDocumentType.OTHER,
        confidence: 0.1,
        detectedLanguage,
        reason: 'No readable text extracted from document.',
        extractedTextAvailability: false,
      };
    }

    // 1. Income Certificate
    const incomeSignals = [
      'income certificate', 'आय प्रमाण', 'वार्षिक आय', 'पारिवारिक आय', 'annual income',
      'family income', 'source of income', 'aay praman', 'income tax'
    ];
    const incomeMatches = incomeSignals.filter((s) => combined.includes(s));
    if (incomeMatches.length >= 2 || combined.includes('income certificate') || combined.includes('आय प्रमाण')) {
      const conf = Math.min(0.98, 0.75 + incomeMatches.length * 0.08);
      return {
        documentType: CitizenDocumentType.INCOME_CERTIFICATE,
        confidence: Number(conf.toFixed(2)),
        detectedLanguage,
        reason: `Detected income certificate terminology (${incomeMatches.slice(0, 3).join(', ')}).`,
        extractedTextAvailability: true,
      };
    }

    // 2. Land Record / Khatauni
    const landSignals = [
      'record of rights', 'khatauni', 'khasra', 'खतौनी', 'रकबा', 'land holding',
      'jamabandi', 'tenure holder', 'khata number', 'भूमि सुधार', 'hectare', 'acres'
    ];
    const landMatches = landSignals.filter((s) => combined.includes(s));
    if (landMatches.length >= 2 || combined.includes('khatauni') || combined.includes('खतौनी') || combined.includes('record of rights')) {
      const conf = Math.min(0.98, 0.75 + landMatches.length * 0.08);
      return {
        documentType: CitizenDocumentType.LAND_RECORD,
        confidence: Number(conf.toFixed(2)),
        detectedLanguage,
        reason: `Detected revenue and land records terminology (${landMatches.slice(0, 3).join(', ')}).`,
        extractedTextAvailability: true,
      };
    }

    // 3. Farmer Certificate / KCC
    const farmerSignals = [
      'kisan credit card', 'farmer identification', 'किसान पहचान', 'कृषक श्रेणी',
      'active farmer', 'cultivable land', 'kcc', 'krishi'
    ];
    const farmerMatches = farmerSignals.filter((s) => combined.includes(s));
    if (farmerMatches.length >= 2 || combined.includes('kisan credit card') || combined.includes('किसान पहचान')) {
      const conf = Math.min(0.98, 0.75 + farmerMatches.length * 0.08);
      return {
        documentType: CitizenDocumentType.FARMER_CERTIFICATE,
        confidence: Number(conf.toFixed(2)),
        detectedLanguage,
        reason: `Detected agricultural farmer identification terminology.`,
        extractedTextAvailability: true,
      };
    }

    // 4. Caste Certificate
    const casteSignals = [
      'caste certificate', 'जाति प्रमाण', 'scheduled caste', 'scheduled tribe',
      'other backward class', 'obc', 'sc/st', 'social category'
    ];
    const casteMatches = casteSignals.filter((s) => combined.includes(s));
    if (casteMatches.length >= 1 || combined.includes('caste certificate') || combined.includes('जाति प्रमाण')) {
      const conf = Math.min(0.96, 0.8 + casteMatches.length * 0.08);
      return {
        documentType: CitizenDocumentType.CASTE_CERTIFICATE,
        confidence: Number(conf.toFixed(2)),
        detectedLanguage,
        reason: `Detected social category/caste certificate terminology.`,
        extractedTextAvailability: true,
      };
    }

    // 5. Residence / Domicile Certificate
    const residenceSignals = [
      'residence certificate', 'निवास प्रमाण', 'domicile certificate', 'bonafide resident',
      'स्थानीय निवास', 'permanent resident'
    ];
    const residenceMatches = residenceSignals.filter((s) => combined.includes(s));
    if (residenceMatches.length >= 1) {
      return {
        documentType: CitizenDocumentType.RESIDENCE_CERTIFICATE,
        confidence: 0.92,
        detectedLanguage,
        reason: `Detected residence/domicile verification terminology.`,
        extractedTextAvailability: true,
      };
    }

    // 6. Identity Document (Aadhaar / Voter ID / PAN)
    const idSignals = [
      'unique identification', 'aadhaar', 'election commission', 'voter id', 'pan card',
      'income tax department', 'identity card', 'भारत सरकार'
    ];
    const idMatches = idSignals.filter((s) => combined.includes(s));
    if (idMatches.length >= 2 || combined.includes('aadhaar') || combined.includes('voter id')) {
      return {
        documentType: CitizenDocumentType.IDENTITY_DOCUMENT,
        confidence: 0.95,
        detectedLanguage,
        reason: `Detected national identity card credentials.`,
        extractedTextAvailability: true,
      };
    }

    // 7. Bank Document
    const bankSignals = ['bank passbook', 'account number', 'ifsc', 'branch', 'account statement', 'savings account'];
    const bankMatches = bankSignals.filter((s) => combined.includes(s));
    if (bankMatches.length >= 2) {
      return {
        documentType: CitizenDocumentType.BANK_DOCUMENT,
        confidence: 0.9,
        detectedLanguage,
        reason: `Detected bank account statement or passbook keywords.`,
        extractedTextAvailability: true,
      };
    }

    // Default: OTHER
    return {
      documentType: CitizenDocumentType.OTHER,
      confidence: 0.5,
      detectedLanguage,
      reason: 'General document. Specific official category could not be established with high confidence.',
      extractedTextAvailability: true,
    };
  }
}

export const documentClassifierService = new DocumentClassifierService();
