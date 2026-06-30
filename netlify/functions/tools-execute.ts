// netlify/functions/tools-execute.ts
import type { Handler } from '@netlify/functions';
import { GoogleGenAI } from '@google/genai';
import { getDb, jsonResponse } from './_firebase';
import { authenticateRequest } from './_auth';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { getIntelligentFallback } from './_fallback';

const TOOL_COSTS: Record<string, number> = {
  names: 35,
  password: 30,
  bio: 40,
  youtube: 40,
  thumbnail: 50,
  tags: 30,
  cpm: 30,
  views: 30,
  prompt: 45,
  summarizer: 40,
  cv: 50,
  caption: 40,
  hashtags: 30,
  convert: 35,
};

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY não definida.');
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

function buildPrompt(toolId: string, params: any): { system: string; user: string } {
  const system =
    'Você é o núcleo de inteligência artificial da WB inteligencia. Seus resultados são incrivelmente atraentes, profissionais, modernos e de altíssimo nível. Responda sempre em português do Brasil (PT-BR).';

  let user = '';
  switch (toolId) {
    case 'names':
      user = `Gere 10 ideias de nomes criativos, chamativos e modernos para o seguinte nicho/tema: "${params.keyword}".\nAdicione uma breve explicação do significado de cada nome.`;
      break;
    case 'bio':
      user = `Gere 3 variações de bios profissionais para Instagram de um(a) "${params.profession}" no nicho "${params.niche}".\nTom: "${params.tone}".\nInclua emojis, CTA e hashtags relevantes.`;
      break;
    case 'youtube':
      user = `Gere 5 títulos de alto CTR e virais para o YouTube sobre: "${params.topic}".\nUse copywriting (curiosidade, urgência, contraste) e explique o gancho de cada título.`;
      break;
    case 'tags':
      user = `Gere tags otimizadas para SEO no YouTube para: "${params.topic}".\nDivida em Alto Volume, Médias e Cauda Longa, separadas por vírgula.`;
      break;
    case 'prompt':
      user = `Transforme este prompt simples em um Master Prompt avançado:\n"${params.rawPrompt}"\nContexto: "${params.context}".\nEstruture com Contexto, Instruções, Restrições, Tom de Voz e Exemplo de Saída.`;
      break;
    case 'summarizer':
      user = `Crie um resumo executivo elegante e conciso do texto:\n\n"${params.text}"\n\nMáx. 3 parágrafos + 5 insights em bullet points.`;
      break;
    case 'cv':
      user = `Otimize estas informações curriculares:\nNome: "${params.name}"\nProfissão: "${params.profession}"\nExperiência: "${params.experience}"\nCompetências: "${params.skills}".\nEntregue perfil polido, conquistas com verbos de ação e estrutura ideal.`;
      break;
    case 'caption':
      user = `Gere 3 legendas magnéticas para rede social sobre: "${params.topic}".\nPlataforma: "${params.platform || 'Instagram'}".\nInclua hooks, parágrafos espaçados, CTA e emojis.`;
      break;
    case 'hashtags':
      user = `Crie 30 hashtags segmentadas para: "${params.topic}".\nAgrupe em Grande Alcance, Médio Alcance e Nicho.`;
      break;
    case 'thumbnail':
      user = `Você é diretor de arte de thumbnails virais. Para o tema: "${params.topic}", forneça: elemento visual principal, texto de até 4 palavras, paleta de cores, descrição do fundo e dicas de CTR.`;
      break;
    default:
      user = `Gere uma resposta criativa para o tema: "${params.prompt || params.topic || 'Geral'}"`;
  }
  return { system, user };
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  if (event.httpMethod !== 'POST') return jsonResponse(405, { error: 'Método não permitido' });

  try {
    const auth = await authenticateRequest(event.headers as Record<string, string>);
    if (!auth) {
      return jsonResponse(401, { error: 'Sessão inválida ou expirada. Faça login novamente.' });
    }

    const { toolId, params } = JSON.parse(event.body || '{}');
    if (!toolId) return jsonResponse(400, { error: 'ID da ferramenta não especificado.' });

    const cost = TOOL_COSTS[toolId] || 35;
    const db = getDb();
    const userRef = doc(db, 'users', auth.user.id);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return jsonResponse(404, { error: 'Usuário não encontrado.' });

    const userData = userSnap.data();
    if ((userData.credits || 0) < cost) {
      return jsonResponse(403, {
        error: `Créditos insuficientes. Esta ferramenta necessita de ${cost} créditos, mas você possui apenas ${userData.credits} créditos.`,
      });
    }

    // Deduz os créditos antes de processar
    await updateDoc(userRef, { credits: increment(-cost) });

    let result: any = null;

    try {
      if (toolId === 'password') {
        const length = parseInt(params.length) || 16;
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';
        let password = '';
        for (let i = 0; i < length; i++) password += chars.charAt(Math.floor(Math.random() * chars.length));
        result = {
          password,
          strength: 'Forte',
          entropy: Math.round(length * Math.log2(chars.length)),
          tips: [
            'Nunca reutilize esta senha em outros sites.',
            'Ative a autenticação de dois fatores (2FA) sempre que disponível.',
            'Guarde esta senha em um gerenciador de senhas confiável.',
          ],
        };
      } else if (toolId === 'cpm') {
        const costAmount = parseFloat(params.cost) || 0;
        const impressions = parseInt(params.impressions) || 0;
        const cpm = parseFloat(params.cpm) || 0;
        const calculated: Record<string, number> = {};
        if (costAmount && impressions) {
          calculated.cpm = (costAmount / impressions) * 1000;
          calculated.cost = costAmount;
          calculated.impressions = impressions;
        } else if (cpm && impressions) {
          calculated.cost = (cpm * impressions) / 1000;
          calculated.cpm = cpm;
          calculated.impressions = impressions;
        } else if (costAmount && cpm) {
          calculated.impressions = (costAmount / cpm) * 1000;
          calculated.cost = costAmount;
          calculated.cpm = cpm;
        }
        result = { calculated, explanation: 'O Custo por Mil (CPM) é o valor cobrado para cada 1.000 exibições de um anúncio.' };
      } else if (toolId === 'views') {
        const targetEarnings = parseFloat(params.targetEarnings) || 0;
        const averageCpm = parseFloat(params.averageCpm) || 2.5;
        const requiredViews = targetEarnings > 0 && averageCpm > 0 ? (targetEarnings / averageCpm) * 1000 : 0;
        result = {
          targetEarnings,
          averageCpm,
          requiredViews: Math.round(requiredViews),
          explanation: `Para ganhar R$ ${targetEarnings.toFixed(2)} com CPM médio de R$ ${averageCpm.toFixed(2)}, são necessárias aproximadamente ${Math.round(requiredViews).toLocaleString('pt-BR')} visualizações monetizadas.`,
        };
      } else if (toolId === 'convert') {
        const textInput = params.text || '';
        const conversionType = params.type || 'uppercase';
        let convertedText = '';
        if (conversionType === 'uppercase') convertedText = textInput.toUpperCase();
        else if (conversionType === 'lowercase') convertedText = textInput.toLowerCase();
        else if (conversionType === 'reverse') convertedText = textInput.split('').reverse().join('');
        else if (conversionType === 'base64encode') convertedText = Buffer.from(textInput).toString('base64');
        else if (conversionType === 'base64decode') {
          try { convertedText = Buffer.from(textInput, 'base64').toString('utf-8'); }
          catch { convertedText = 'Erro: Base64 inválido'; }
        } else convertedText = textInput;
        result = { convertedText, text: convertedText, type: conversionType };
      } else {
        const { system, user } = buildPrompt(toolId, params);
        try {
          const client = getGeminiClient();
          const response = await client.models.generateContent({
            model: 'gemini-1.5-flash',
            contents: user,
            config: { systemInstruction: system },
          });
          result = { text: response.text };
        } catch (geminiError: any) {
          console.error('Gemini call failed:', geminiError.message);
          result = {
            text: getIntelligentFallback(toolId, params),
            isFallback: true,
            warning: 'Aviso: Executando no modo de demonstração local offline de alta fidelidade.',
          };
        }
      }

      const finalSnap = await getDoc(userRef);
      const remainingCredits = finalSnap.data()?.credits ?? 0;

      return jsonResponse(200, {
        success: true,
        result,
        consumedCredits: cost,
        remainingCredits,
      });
    } catch (innerError: any) {
      // Restaura créditos em caso de erro de processamento
      await updateDoc(userRef, { credits: increment(cost) });
      throw innerError;
    }
  } catch (error: any) {
    console.error('Erro ao executar ferramenta:', error);
    return jsonResponse(500, {
      error: 'Ocorreu um erro ao processar sua solicitação no servidor. Seus créditos foram restaurados.',
      details: error.message,
    });
  }
};
