// netlify/functions/_fallback.ts
// Respostas de demonstração de alta fidelidade usadas quando GEMINI_API_KEY
// não está configurada ou a chamada à API falha.

export function getIntelligentFallback(toolId: string, params: any): string {
  switch (toolId) {
    case 'names':
      return `### 💡 Ideias de Nomes Inteligentes para "${params.keyword || 'Geral'}" (Modo Demonstração)

1. **Nexus ${params.keyword || 'Brand'}**
   - *Significado:* Representa conexão profunda, um elo central entre tecnologia e sofisticação.
   - *Destaque:* Nome curto, fácil de lembrar e altamente sonoro para marcas premium.

2. **Aura ${params.keyword || 'Studio'}**
   - *Significado:* Transmite sofisticação, essência, energia e presença marcante.
   - *Destaque:* Perfeito para agências criativas e marcas inovadoras.

3. **Vortex ${params.keyword || 'Tech'}**
   - *Significado:* Representa movimento rápido, poder de atração e revolução de ideias.
   - *Destaque:* Transmite força, modernidade e impacto imediato.

4. **WB ${params.keyword || 'Lab'}**
   - *Significado:* Combina as iniciais de liderança com inovação experimental e técnica.
   - *Destaque:* Nome institucional forte, ideal para startups e plataformas tecnológicas.

5. **Intellecta**
   - *Significado:* Focado em inteligência, refinamento estratégico e clareza analítica.
   - *Destaque:* Excelente para consultorias, ferramentas e serviços de valor agregado.`;

    case 'bio':
      return `### ✨ Bios Otimizadas para Instagram | Nicho: ${params.niche || 'Negócios'} (Modo Demonstração)

#### 🚀 Opção 1: Focada em Autoridade (Tom: ${params.tone || 'Profissional'})
**${params.profession || 'Especialista'}** | Criatividade & Impacto
💎 Transformando ideias comuns em negócios altamente lucrativos
🎯 Mais de +10k mentes impactadas pelo Brasil
👇 Agende sua consultoria exclusiva hoje:
[Seu link aqui]

#### 🔥 Opção 2: Moderna e Direta (Tom: ${params.tone || 'Profissional'})
👋 Olá, sou o(a) **${params.profession || 'Profissional'}**
⚡ Descomplicando o mercado de ${params.niche || 'Conteúdo'} diariamente
💡 Dicas diárias nos stories para acelerar seu processo
🔥 Faça parte da nossa comunidade exclusiva:
[Seu link aqui]

#### ⭐ Opção 3: Inspiradora & Empreendedora (Tom: ${params.tone || 'Profissional'})
**${params.profession || 'Estrategista'}** • Ideias que conectam
🚀 Ajudando marcas a encontrarem sua voz única no digital
📈 Crescimento estratégico e design profissional
📬 Parcerias via DM ou link abaixo:
[Seu link aqui]`;

    case 'youtube':
      return `### 🎬 Títulos de Alta Conversão para: "${params.topic || 'Geral'}" (Modo Demonstração)

1. **"O Segredo Revelado: Como Fazer ${params.topic || 'Isso'} Sem Cometer Esses 3 Erros!"**
   - *Gancho:* Curiosidade e prevenção de dor.

2. **"Eu Testei o Método Mais Rápido de ${params.topic || 'Isso'} (E Me Surpreendi com o Resultado)"**
   - *Gancho:* Prova social e curiosidade.

3. **"Não Comece em ${params.topic || 'Isso'} Antes de Ver Este Vídeo! (A Verdade Oculta)"**
   - *Gancho:* Medo de perder algo (FOMO).

4. **"Passo a Passo Definitivo para Dominar ${params.topic || 'Isso'} em Poucos Minutos"**
   - *Gancho:* Simplicidade e rapidez.

5. **"Do Zero ao Profissional em ${params.topic || 'Isso'}: Guia Prático sem Enrolação"**
   - *Gancho:* Promessa clara de transformação.`;

    case 'tags':
      return `### 🏷️ Otimização de Tags para: "${params.topic || 'Geral'}" (Modo Demonstração)

#### 🚀 Tags de Alto Volume (Principais):
\`\`\`text
${params.topic || 'tutorial'}, como fazer ${params.topic || 'isso'}, ${params.topic || 'passo a passo'}, curso ${params.topic || 'completo'}, guia ${params.topic || '2026'}
\`\`\`

#### 🎯 Tags Médias (Especificas):
\`\`\`text
dicas de ${params.topic || 'conteudo'}, ${params.topic || 'marketing digital'}, melhores tecnicas de ${params.topic || 'desenvolvimento'}, segredos de ${params.topic || 'produção'}
\`\`\`

#### 📈 Tags de Cauda Longa (Long-tail SEO):
\`\`\`text
como aprender ${params.topic || 'isso'} do zero rapido, tutorial completo de ${params.topic || 'isso'} para iniciantes, guia pratico de ${params.topic || 'isso'} gratis
\`\`\`

*Dica: Cole diretamente no painel do YouTube Studio para maximizar o SEO do seu canal.*`;

    case 'prompt':
      return `### 🤖 Prompt de Engenharia Avançada (Master Prompt) (Modo Demonstração)

**Contexto:** Você é um especialista sênior altamente qualificado no nicho de **${params.context || 'Tecnologia'}**.

**Instruções de Atuação:**
1. Execute a seguinte tarefa com extrema precisão: "${params.rawPrompt || 'Escreva uma introdução cativante'}".
2. Desenvolva os argumentos fundamentando-os com dados lógicos e exemplos práticos.
3. Evite redundâncias, clichês vazios e frases desnecessárias.

**Restrições e Diretrizes:**
- Responda estritamente em português do Brasil (PT-BR).
- Mantenha uma estrutura hierárquica usando tópicos (Markdown).
- Responda de forma direta, sem introduções robóticas.

**Tom de Voz:** Persuasivo, didático, focado em clareza extrema e com autoridade intelectual.`;

    case 'summarizer':
      return `### 📝 Resumo Executivo Profissional (Modo Demonstração)

O texto fornecido aborda com profundidade a importância da otimização de processos e da aplicação da inteligência artificial para maximizar a conversão e eficiência das tarefas digitais diárias.

Adicionalmente, discute-se o impacto da centralização de ferramentas em plataformas unificadas de alta performance, melhorando exponencialmente a produtividade de criadores de conteúdo.

#### ⚡ Principais Insights Extraídos:
- **Automatização Essencial:** economiza até 40% do tempo produtivo semanal.
- **Engajamento Visual:** títulos magnéticos e thumbnails de alto impacto são cruciais.
- **Decisões baseadas em CPM:** focar nos conteúdos que de fato geram receita.
- **Sintetização de Textos:** acelera a tomada de decisões.
- **SEO Otimizado:** tags e hashtags segmentadas dobram o alcance orgânico.`;

    case 'cv':
      return `### 📄 Currículo Premium Otimizado para "${params.name || 'Candidato'}" (Modo Demonstração)

**Perfil Profissional:**
🚀 **${params.profession || 'Profissional Técnico'}** focado em impulsionar resultados extraordinários, com sólida vivência em **${params.skills || 'Estratégia e Operações'}**.

**Sugestões de Realizações:**
- **Liderou** a reestruturação dos processos operacionais, aumentando a eficiência em 18%.
- **Desenvolveu** estratégias analíticas avançadas baseadas em dados.
- **Implementou** ferramentas inteligentes que reduziram tempo de execução em 30%.

**Competências de Impacto:**
- Planejamento Estratégico & Análise de Métricas
- Liderança Ágil e Gestão de Fluxos de Trabalho
- Comunicação Assertiva e Negociação`;

    case 'caption':
      return `### 📱 Legendas Criativas para: "${params.topic || 'Geral'}" | Plataforma: ${params.platform || 'Instagram'} (Modo Demonstração)

#### ⚡ Opção 1: O Gancho de Curiosidade
Você já se perguntou por que algumas pessoas têm resultados incríveis em **${params.topic || 'isso'}**? 🤔

A verdade é que não existe mágica, existe método. Comente "EU QUERO" que te envio o guia! 👇🔥

#### 💡 Opção 2: Direta e Focada em Valor
1️⃣ Menos teoria, mais execução diária.
2️⃣ Use ferramentas inteligentes para poupar seu tempo.
3️⃣ Aprenda com quem já chegou lá.

Salve esse post e compartilhe! 🚀📌

#### 🔥 Opção 3: Inspiracional
A evolução acontece fora da zona de conforto. Acesse o link na bio! 🔗✨`;

    case 'hashtags':
      return `### 📌 Hashtags Otimizadas para: "${params.topic || 'Geral'}" (Modo Demonstração)

#### 🔥 Hashtags de Grande Alcance:
\`\`\`text
#marketingdigital #sucesso #inovacao #tecnologia #brasil #viral #dicas #negocios #produtividade #foco
\`\`\`

#### 🎯 Hashtags de Médio Alcance:
\`\`\`text
#${(params.topic || 'conteudodigital').toLowerCase().replace(/\s+/g, '')} #wbinteligencia #ferramentasdigitais #empreendedordigital
\`\`\`

#### 📈 Hashtags de Nicho:
\`\`\`text
#dicasde${(params.topic || 'seo').toLowerCase().replace(/\s+/g, '')} #metodologiapratica #produtividadepremium
\`\`\`

*Use entre 10 a 15 hashtags por postagem.*`;

    case 'thumbnail':
      return `### 🎨 Projeto de Thumbnail Viral: "${params.topic || 'Geral'}" (Modo Demonstração)

#### 1️⃣ Elemento Visual Principal:
- Um personagem expressivo apontando para um gráfico ascendente em neon.

#### 2️⃣ Texto de Alto Impacto:
- **"${(params.topic || 'NUNCA').split(' ')[0]?.toUpperCase()} REVELADO!"** em fonte gigante, negrito.

#### 3️⃣ Paleta de Cores:
- **Fundo:** Azul Escuro / Cinza Chumbo com efeito de desfoque radial.
- **Texto:** Amarelo Elétrico ou Laranja Fluorescente.

#### 4️⃣ Detalhes do Fundo:
- Interface técnica sutilmente desfocada, sensação de IA de alto nível.

#### 5️⃣ Dica de CTR:
- Texto à esquerda, elemento visual à direita, seguindo o fluxo de leitura ocular.`;

    default:
      return `Resultado gerado para o tema: ${params.topic || 'Geral'}`;
  }
}
