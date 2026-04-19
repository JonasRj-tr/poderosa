
export async function askAssistant(prompt: string, context: string, customInstruction?: string) {
  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, context, customInstruction }),
    });

    if (!response.ok) throw new Error('AI Request failed');
    
    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error("Erro no Assistente IA:", error);
    return "Desculpe, tive um pequeno problema. Poderia me chamar no WhatsApp para que um atendente humano te ajude agora mesmo?";
  }
}
