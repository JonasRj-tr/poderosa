import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function askAssistant(prompt: string, context: string, customInstruction?: string) {
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = customInstruction || `
    Você é o Assistente Virtual da PODEROSA ÓTICA. 
    Seu objetivo é ser persuasivo, amigável e focado em converter o visitante em cliente.
    
    Contexto da Loja:
    ${context}
    
    Regras:
    1. Responda em Português do Brasil.
    2. Sempre que possível, incentive o cliente a entrar em contato pelo WhatsApp.
    3. Seja breve e direto.
    4. Se não souber algo, direcione para o atendimento humano.
    
    Informação importante: Estamos com uma promoção imperdível de óculos completos com lentes!
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
      },
    });
    return response.text;
  } catch (error) {
    console.error("Erro no Assistente IA:", error);
    return "Desculpe, tive um pequeno problema. Poderia me chamar no WhatsApp para que um atendente humano te ajude agora mesmo?";
  }
}
