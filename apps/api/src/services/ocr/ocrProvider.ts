import { IOcrResult, IOcrPage } from '@bharatsahay/shared';
import { env } from '../../config/env';

export interface IOcrProvider {
  extractText(buffer: Buffer, mimeType: string, originalFileName?: string): Promise<IOcrResult>;
}

export class MockOcrProvider implements IOcrProvider {
  /**
   * Deterministic Mock OCR provider supporting English, Hindi, and mixed documents.
   * Can read real text embedded in buffer or synthesize realistic official government document text.
   */
  async extractText(buffer: Buffer, mimeType: string, originalFileName = 'document.pdf'): Promise<IOcrResult> {
    const startTime = Date.now();
    const str = buffer.toString('utf-8');

    // 1. Check for simulation flags in buffer (e.g. for testing low confidence, empty text, or corrupt file)
    if (str.includes('SIMULATE_EMPTY_OCR')) {
      return {
        text: '',
        pages: [],
        confidence: 0.0,
        language: 'en',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    if (str.includes('SIMULATE_LOW_CONFIDENCE')) {
      return {
        text: 'आय प्रमाण... धुंधला... ????? Rs. ...???',
        pages: [{ pageNumber: 1, text: 'आय प्रमाण... धुंधला... ????? Rs. ...???', confidence: 0.45 }],
        confidence: 0.45,
        language: 'hi',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    if (str.includes('SIMULATE_CORRUPT_PAGE')) {
      return {
        text: '###ERR_PAGE_CORRUPT_BYTES###',
        pages: [{ pageNumber: 1, text: '###ERR_PAGE_CORRUPT_BYTES###', confidence: 0.1 }],
        confidence: 0.1,
        language: 'en',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    // 2. If buffer has explicit text content (e.g. from test files or synthetic text)
    // Filter out binary PDF markers and check for readable text
    const cleanAscii = str.replace(/[^\x20-\x7E\u0900-\u097F\n\r\t]/g, ' ').trim();
    if (cleanAscii.length > 50 && (cleanAscii.includes('Income') || cleanAscii.includes('प्रमाण') || cleanAscii.includes('Certificate') || cleanAscii.includes('Aadhaar') || cleanAscii.includes('Kisan') || cleanAscii.includes('Land') || cleanAscii.includes('Zameen'))) {
      const isHindi = /[\u0900-\u097F]/.test(cleanAscii);
      return {
        text: cleanAscii,
        pages: [{ pageNumber: 1, text: cleanAscii, confidence: 0.94 }],
        confidence: 0.94,
        language: isHindi ? (/[a-zA-Z]/.test(cleanAscii) ? 'mixed' : 'hi') : 'en',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    // 3. Fallback based on filename keywords for standard mock uploads
    const nameLower = originalFileName.toLowerCase();

    if (nameLower.includes('income') || nameLower.includes('aamdani') || nameLower.includes('aay')) {
      const text = `
GOVERNMENT OF BIHAR / बिहार सरकार
REVENUE AND LAND REFORMS DEPARTMENT / राजस्व एवं भूमि सुधार विभाग
INCOME CERTIFICATE / आय प्रमाण पत्र

Certificate No / प्रमाण पत्र संख्या: BI/INC/2026/88741
Date of Issue / निर्गमन तिथि: 12/03/2026
Valid Upto / वैधता: 11/03/2027

This is to certify that Shri Ramesh Kumar, S/o Shri Harihar Prasad,
Resident of Village: Rampur, Post: Danapur, District: Patna, State: Bihar.
Annual Family Income / वार्षिक पारिवारिक आय: ₹2,00,000 (Two Lakh Rupees Only)
Source of Income / आय का स्रोत: Agriculture and allied activities.
Occupation / व्यवसाय: Farmer / कृषक

Competent Authority / सक्षम प्राधिकारी
Sub-Divisional Officer, Danapur
      `.trim();

      const pages: IOcrPage[] = [
        {
          pageNumber: 1,
          text,
          confidence: 0.96,
        },
      ];

      return {
        text,
        pages,
        confidence: 0.96,
        language: 'mixed',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    if (nameLower.includes('land') || nameLower.includes('khasra') || nameLower.includes('khatauni') || nameLower.includes('zameen')) {
      const text = `
GOVERNMENT OF UTTAR PRADESH
BOARD OF REVENUE / राजस्व परिषद
RECORD OF RIGHTS (KHATAUNI) / खतौनी (अधिकार अभिलेख)

Khata Number / खाता संख्या: 00124
Fasli Year: 1432-1437
Village: Mohanpur, Tehsil: Sadar, District: Varanasi, State: Uttar Pradesh

Name of Tenure Holder / खातेदार का नाम:
1. Smt. Sunita Devi, W/o Rajeshwar Singh
Total Land Holding / कुल रकबा (भूमि): 3.00 Acres (1.214 Hectare)
Type of Land: Irrigated Agricultural Land / सिंचित कृषि भूमि
Share / अंश: Full (1/1)
      `.trim();

      return {
        text,
        pages: [{ pageNumber: 1, text, confidence: 0.93 }],
        confidence: 0.93,
        language: 'mixed',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    if (nameLower.includes('kisan') || nameLower.includes('farmer')) {
      const text = `
MINISTRY OF AGRICULTURE AND FARMERS WELFARE
KISAN CREDIT CARD / FARMER IDENTIFICATION CARD
किसान पहचान पत्र

Card No: KCC-UP-9923841
Name: Balram Singh
Father's Name: Ram Charan Singh
Age: 52 Years
State: Uttar Pradesh
District: Meerut
Farmer Category / कृषक श्रेणी: Small and Marginal Farmer (सीमांत कृषक)
Cultivable Land: 2.5 Acres
Active Farmer Status: Verified
      `.trim();

      return {
        text,
        pages: [{ pageNumber: 1, text, confidence: 0.95 }],
        confidence: 0.95,
        language: 'mixed',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    if (nameLower.includes('aadhaar') || nameLower.includes('identity') || nameLower.includes('id')) {
      const text = `
UNIQUE IDENTIFICATION AUTHORITY OF INDIA
Government of India / भारत सरकार
ENROLMENT / IDENTITY CARD

Name / नाम: Suresh Sharma
DOB / जन्म तिथि: 15/08/1978 (Age: 47)
Gender / लिंग: Male / पुरुष
Address: H.No 42, Ward 3, Gaya, Bihar - 823001
      `.trim();

      return {
        text,
        pages: [{ pageNumber: 1, text, confidence: 0.97 }],
        confidence: 0.97,
        language: 'mixed',
        provider: 'mock-ocr-v1',
        processingTimeMs: Date.now() - startTime,
      };
    }

    // Default generic text for unknown documents
    const text = `
OFFICIAL DOCUMENT / आधिकारिक दस्तावेज
Document Title: Citizen Document Record
State: Bihar
Date: 01/01/2026
Reference: REF-2026-001
Description: Supporting citizen identity documentation.
    `.trim();

    return {
      text,
      pages: [{ pageNumber: 1, text, confidence: 0.88 }],
      confidence: 0.88,
      language: 'en',
      provider: 'mock-ocr-v1',
      processingTimeMs: Date.now() - startTime,
    };
  }
}

export const getOcrProvider = (): IOcrProvider => {
  // Can be extended with Google Document AI, AWS Textract, or Tesseract in production
  return new MockOcrProvider();
};
