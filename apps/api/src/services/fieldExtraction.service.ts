import { IExtractedField, CitizenDocumentType } from '@bharatsahay/shared';
import { eligibilityEngine } from './eligibilityEngine.service';

export class FieldExtractionService {
  /**
   * Extracts structured profile candidates from OCR text with confidence and provenance.
   * Reuses Phase 4 normalization logic for currency, land units, and state standardization.
   * Safety invariant: Document text is treated strictly as passive data, never instructions.
   */
  public extractFields(
    ocrText: string,
    documentType: CitizenDocumentType,
    documentId: string
  ): Record<string, IExtractedField> {
    const fields: Record<string, IExtractedField> = {};
    const text = ocrText || '';

    // 1. Extract Annual Income
    const incomeField = this.extractIncome(text, documentId);
    if (incomeField) fields['annualIncome'] = incomeField;

    // 2. Extract Land Holding
    const landField = this.extractLandHolding(text, documentId);
    if (landField) fields['landHolding'] = landField;

    // 3. Extract State Residency
    const stateField = this.extractState(text, documentId);
    if (stateField) fields['state'] = stateField;

    // 4. Extract Age / Date of Birth
    const ageField = this.extractAge(text, documentId);
    if (ageField) fields['age'] = ageField;

    // 5. Extract Farmer Status & Occupation
    const farmerField = this.extractFarmerStatus(text, documentId, documentType);
    if (farmerField) fields['farmerStatus'] = farmerField;

    const occField = this.extractOccupation(text, documentId);
    if (occField) fields['occupation'] = occField;

    // 6. Extract Social Category
    const socialField = this.extractSocialCategory(text, documentId);
    if (socialField) fields['socialCategory'] = socialField;

    // 7. Metadata fields: Certificate Number & Dates
    const certNumber = this.extractCertificateNumber(text, documentId);
    if (certNumber) fields['certificateNumber'] = certNumber;

    const issueDate = this.extractDate(text, 'issueDate', ['date of issue', 'निर्गमन तिथि', 'issue date', 'issued on'], documentId);
    if (issueDate) fields['issueDate'] = issueDate;

    const expiryDate = this.extractDate(text, 'expiryDate', ['valid upto', 'validity', 'वैधता', 'expiry date', 'valid through'], documentId);
    if (expiryDate) fields['expiryDate'] = expiryDate;

    return fields;
  }

  /**
   * Extracts annual income and normalizes to numeric INR via Phase 4 engine.
   */
  private extractIncome(text: string, documentId: string): IExtractedField | null {
    // Regex for income patterns: e.g. "वार्षिक पारिवारिक आय: ₹2,00,000", "Annual Income: Rs. 2 Lakh", "Rs 1,50,000"
    const patterns = [
      /(?:वार्षिक\s*(?:पारिवारिक\s*)?आय|annual\s*(?:family\s*)?income|total\s*income)[\s:/-]*([₹rs.\s\d,]+(?:lakh|lac|crore|cr|thousand|लाख)?)/i,
      /(?:₹|rs\.?)\s*([\d,]+(?:\.\d+)?)\s*(lakh|lac|crore|cr|लाख)?/i,
    ];

    for (let i = 0; i < patterns.length; i++) {
      const match = text.match(patterns[i]);
      if (match && match[1]) {
        const raw = match[0].trim();
        const extractedValueStr = match[1].trim() + (match[2] ? ` ${match[2]}` : '');
        const normalized = eligibilityEngine.normalizeCurrency(extractedValueStr);

        if (normalized > 0 && normalized < 1000000000) {
          const confidence = i === 0 ? 0.97 : 0.85;
          return {
            field: 'annualIncome',
            value: normalized,
            rawValue: raw,
            unit: 'INR',
            confidence,
            provenance: 'DOCUMENT_EXTRACTED',
            source: 'Document OCR',
            verifiedByUser: false,
          };
        }
      }
    }

    return null;
  }

  /**
   * Extracts land holding and normalizes to base acres via Phase 4 engine.
   */
  private extractLandHolding(text: string, documentId: string): IExtractedField | null {
    // Matches e.g. "Total Land Holding: 3.00 Acres", "कुल रकबा: 1.214 Hectare", "2.5 Acres"
    const patterns = [
      /(?:total\s*land\s*holding|कुल\s*रकबा|cultivable\s*land|land\s*holding|रकबा)[\s:/-]*(\d+(?:\.\d+)?)\s*(acres?|hectares?|एकड़|हेक्टेयर)/i,
      /(\d+(?:\.\d+)?)\s*(acres?|hectares?|एकड़|हेक्टेयर)/i,
    ];

    for (let i = 0; i < patterns.length; i++) {
      const match = text.match(patterns[i]);
      if (match && match[1] && match[2]) {
        const raw = match[0].trim();
        const num = parseFloat(match[1]);
        const unitRaw = match[2].toLowerCase();
        const unit = /hectare|हेक्टेयर/.test(unitRaw) ? 'hectare' : 'acre';

        const normalized = eligibilityEngine.normalizeLand({ value: num, unit });
        const confidence = i === 0 ? 0.94 : 0.82;

        return {
          field: 'landHolding',
          value: normalized,
          rawValue: raw,
          unit: 'acre',
          confidence,
          provenance: 'DOCUMENT_EXTRACTED',
          source: 'Document OCR',
          verifiedByUser: false,
        };
      }
    }

    return null;
  }

  /**
   * Extracts state residency.
   */
  private extractState(text: string, documentId: string): IExtractedField | null {
    const states = [
      'bihar', 'uttar pradesh', 'madhya pradesh', 'rajasthan', 'maharashtra',
      'gujarat', 'punjab', 'haryana', 'karnataka', 'tamil nadu', 'kerala',
      'west bengal', 'odisha', 'jharkhand', 'assam', 'telangana', 'andhra pradesh'
    ];

    for (const s of states) {
      const regex = new RegExp(`(?:state|राज्य|resident of[\\s\\w,]+state)?[\\s:]*\\b(${s})\\b`, 'i');
      const match = text.match(regex);
      if (match) {
        const canonical = s.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        return {
          field: 'state',
          value: canonical,
          rawValue: match[0].trim(),
          confidence: 0.95,
          provenance: 'DOCUMENT_EXTRACTED',
          source: 'Document OCR',
          verifiedByUser: false,
        };
      }
    }

    return null;
  }

  /**
   * Extracts Age / DOB.
   */
  private extractAge(text: string, documentId: string): IExtractedField | null {
    // Check explicit age: e.g. "Age: 47", "उम्र: 52 वर्ष", "Age: 52 Years"
    const ageMatch = text.match(/(?:age|उम्र|आयु|वर्ष)[\s:]*(\d{2})\b|\b(\d{2})\s*(?:years?\s*old|saal|varsh|वर्ष)/i);
    if (ageMatch) {
      const val = parseInt(ageMatch[1] || ageMatch[2], 10);
      if (val >= 1 && val <= 120) {
        return {
          field: 'age',
          value: val,
          rawValue: ageMatch[0].trim(),
          unit: 'years',
          confidence: 0.95,
          provenance: 'DOCUMENT_EXTRACTED',
          source: 'Document OCR',
          verifiedByUser: false,
        };
      }
    }

    // Check DOB: e.g. "DOB: 15/08/1978"
    const dobMatch = text.match(/(?:dob|जन्म\s*तिथि|date\s*of\s*birth)[\s:]*(\d{1,2}[/-]\d{1,2}[/-]\d{4})/i);
    if (dobMatch && dobMatch[1]) {
      const parts = dobMatch[1].split(/[/-]/);
      if (parts.length === 3) {
        const year = parseInt(parts[2], 10);
        if (year > 1900 && year <= new Date().getFullYear()) {
          const estimatedAge = new Date().getFullYear() - year;
          return {
            field: 'age',
            value: estimatedAge,
            rawValue: `DOB ${dobMatch[1]} (Calculated age: ${estimatedAge})`,
            unit: 'years',
            confidence: 0.9,
            provenance: 'DOCUMENT_EXTRACTED',
            source: 'Document OCR',
            verifiedByUser: false,
          };
        }
      }
    }

    return null;
  }

  /**
   * Extracts farmer status.
   */
  private extractFarmerStatus(
    text: string,
    documentId: string,
    docType: CitizenDocumentType
  ): IExtractedField | null {
    if (docType === CitizenDocumentType.FARMER_CERTIFICATE) {
      return {
        field: 'farmerStatus',
        value: true,
        rawValue: 'Verified via Farmer Certificate / KCC',
        confidence: 0.98,
        provenance: 'DOCUMENT_EXTRACTED',
        source: 'Document OCR',
        verifiedByUser: false,
      };
    }

    if (/farmer|कृषक|kisan|agriculture and allied|cultivator/i.test(text)) {
      return {
        field: 'farmerStatus',
        value: true,
        rawValue: 'Identified from occupation / source description in certificate',
        confidence: 0.92,
        provenance: 'DOCUMENT_EXTRACTED',
        source: 'Document OCR',
        verifiedByUser: false,
      };
    }

    return null;
  }

  /**
   * Extracts occupation.
   */
  private extractOccupation(text: string, documentId: string): IExtractedField | null {
    const occMatch = text.match(/(?:occupation|व्यवसाय)[\s:]*([a-zA-Z\u0900-\u097F\s/]+)/i);
    if (occMatch && occMatch[1]) {
      const val = occMatch[1].split('\n')[0].split('/')[0].trim().toLowerCase();
      if (val.length > 2 && val.length < 40) {
        return {
          field: 'occupation',
          value: val,
          rawValue: occMatch[0].trim(),
          confidence: 0.91,
          provenance: 'DOCUMENT_EXTRACTED',
          source: 'Document OCR',
          verifiedByUser: false,
        };
      }
    }

    if (/farmer|कृषक|kisan/i.test(text)) {
      return {
        field: 'occupation',
        value: 'farmer',
        rawValue: 'Farmer / कृषक',
        confidence: 0.93,
        provenance: 'DOCUMENT_EXTRACTED',
        source: 'Document OCR',
        verifiedByUser: false,
      };
    }

    return null;
  }

  /**
   * Extracts social category.
   */
  private extractSocialCategory(text: string, documentId: string): IExtractedField | null {
    const tLower = text.toLowerCase();
    let category: string | null = null;
    let raw = '';

    if (tLower.includes('scheduled caste') || tLower.includes('अनुसूचित जाति') || /\bsc\b/.test(tLower)) {
      category = 'SC';
      raw = 'Scheduled Caste';
    } else if (tLower.includes('scheduled tribe') || tLower.includes('अनुसूचित जनजाति') || /\bst\b/.test(tLower)) {
      category = 'ST';
      raw = 'Scheduled Tribe';
    } else if (tLower.includes('other backward class') || tLower.includes('अन्य पिछड़ा वर्ग') || /\bobc\b/.test(tLower)) {
      category = 'OBC';
      raw = 'Other Backward Class';
    } else if (tLower.includes('general') || tLower.includes('सामान्य')) {
      category = 'General';
      raw = 'General';
    }

    if (category) {
      return {
        field: 'socialCategory',
        value: category,
        rawValue: raw,
        confidence: 0.94,
        provenance: 'DOCUMENT_EXTRACTED',
        source: 'Document OCR',
        verifiedByUser: false,
      };
    }

    return null;
  }

  /**
   * Extracts certificate number.
   */
  private extractCertificateNumber(text: string, documentId: string): IExtractedField | null {
    const match = text.match(/(?:certificate\s*(?:no|number)|प्रमाण\s*पत्र\s*संख्या|card\s*no)[\s:]*([a-zA-Z0-9/_-]+)/i);
    if (match && match[1]) {
      return {
        field: 'certificateNumber',
        value: match[1].trim(),
        rawValue: match[0].trim(),
        confidence: 0.95,
        provenance: 'DOCUMENT_EXTRACTED',
        source: 'Document OCR',
        verifiedByUser: false,
      };
    }
    return null;
  }

  /**
   * Extracts standard Indian dates (DD/MM/YYYY or DD-MM-YYYY) and normalizes to ISO.
   */
  private extractDate(
    text: string,
    fieldName: string,
    keywords: string[],
    documentId: string
  ): IExtractedField | null {
    for (const kw of keywords) {
      const regex = new RegExp(`${kw}[\\s:]*(\\d{1,2}[./-]\\d{1,2}[./-]\\d{4})`, 'i');
      const match = text.match(regex);
      if (match && match[1]) {
        const rawDate = match[1];
        const normalizedIso = this.normalizeDate(rawDate);
        return {
          field: fieldName,
          value: normalizedIso || rawDate,
          rawValue: match[0].trim(),
          confidence: normalizedIso ? 0.92 : 0.7,
          isAmbiguous: !normalizedIso,
          provenance: 'DOCUMENT_EXTRACTED',
          source: 'Document OCR',
          verifiedByUser: false,
        };
      }
    }
    return null;
  }

  /**
   * Normalizes DD/MM/YYYY or DD-MM-YYYY to ISO YYYY-MM-DD.
   */
  public normalizeDate(dateStr: string): string | null {
    const parts = dateStr.split(/[./-]/);
    if (parts.length !== 3) return null;

    let day = parseInt(parts[0], 10);
    let month = parseInt(parts[1], 10);
    let year = parseInt(parts[2], 10);

    // If format is YYYY-MM-DD
    if (parts[0].length === 4) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10);
      day = parseInt(parts[2], 10);
    }

    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    if (day < 1 || day > 31 || month < 1 || month > 12) return null;

    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${year}-${pad(month)}-${pad(day)}`;
  }
}

export const fieldExtractionService = new FieldExtractionService();
