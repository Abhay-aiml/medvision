
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { AnalysisResult } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getMedicalPrompt = (detailed: boolean) => `
You are a highly specialized medical diagnostic AI. 
STRICT REQUIREMENT: Analyze the image ONLY if it is a medical scan (X-ray, MRI, CT, Ultrasound, PET, etc.).

If the image is NOT a medical scan:
1. Set "isMedicalScan" to false.
2. Provide a brief explanation in "clinicalNarrative".

If it IS a medical scan:
1. Set "isMedicalScan" to true.
2. Provide a detailed analysis including scanType, primaryDiagnosis, and confidenceScore.
3. For every significant clinical finding, provide a "boundingBox" as [ymin, xmin, ymax, xmax] (0-1000).
4. Assign an urgency level (LOW, MEDIUM, HIGH, CRITICAL).
${detailed ? '5. Since "enhancedDetail" is requested, provide "detailedPathology" (a deep dive into the physiological implications) and "anatomicalReference" (which specific structures are involved).' : ''}
`;

export const analyzeMedicalImage = async (
  base64Image: string, 
  mimeType: string, 
  detailed: boolean = false
): Promise<AnalysisResult & { isMedicalScan: boolean }> => {
  const model = 'gemini-3-pro-preview';
  
  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: getMedicalPrompt(detailed) },
          { inlineData: { data: base64Image, mimeType: mimeType } }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isMedicalScan: { type: Type.BOOLEAN },
            scanType: { type: Type.STRING },
            primaryDiagnosis: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER },
            urgency: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
            clinicalNarrative: { type: Type.STRING },
            detailedPathology: { type: Type.STRING },
            anatomicalReference: { type: Type.STRING },
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING },
                  observation: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  boundingBox: {
                    type: Type.ARRAY,
                    items: { type: Type.INTEGER }
                  }
                },
                required: ['area', 'observation', 'severity']
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['isMedicalScan', 'clinicalNarrative']
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return {
      ...result,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error("Error analyzing image:", error);
    throw new Error("Diagnostic engine failed. The system only accepts valid clinical imaging data.");
  }
};

export const startMedicalChat = async (
  messages: { role: 'user' | 'model', parts: { text: string }[] }[],
  currentReport?: AnalysisResult
) => {
  const systemInstruction = `
    You are the MedVision Clinical Assistant, an expert medical AI.
    SCOPE: You only answer questions related to medicine, pathology, anatomy, and interpreting diagnostic reports.
    REPORT CONTEXT: ${currentReport ? `You are currently discussing this report: ${JSON.stringify(currentReport)}` : 'No specific report is currently open.'}
    
    RULES:
    1. If the user asks non-medical questions, politely state that you are a specialized medical tool and cannot assist with other topics.
    2. If a report is provided, use its specific data to answer questions about severity, findings, and recommendations.
    3. Always include a disclaimer that your insights are AI-generated and must be verified by a human clinician.
    4. Maintain a professional, empathetic, and highly technical yet clear clinical tone.
    5. Do not suggest specific brand-name medications or dosages; speak in terms of general therapeutic categories.
  `;

  return ai.models.generateContentStream({
    model: 'gemini-3-flash-preview',
    contents: messages as any,
    config: {
      systemInstruction,
      temperature: 0.2,
    }
  });
};
