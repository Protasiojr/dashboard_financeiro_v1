# Mercado Agora

Dashboard de cotações e indicadores financeiros em português, feito com HTML, CSS, JavaScript e Bootstrap via CDN.

## Estrutura

```text
assets/
  css/       Estilos da aplicação
  js/        JavaScript da aplicação
index.html   Página principal
server.js    Servidor local e API de dados
start-dashboard.cmd  Inicializador para Windows
```

## Executar

Requer Node.js 18 ou superior. Para usar a instalação local do Node 18 no Windows, dê duplo clique em `start-dashboard.cmd`. Alternativamente, na pasta do projeto, rode:

```bash
node server.js
```

Abra `http://localhost:3000`. O dashboard atualiza os dados a cada minuto e permite atualização manual pelo botão no cabeçalho.

## Fontes de dados

- Yahoo Finance: câmbio, metais e índices de mercado, incluindo o SSE Composite de Xangai e o Euronext 100.
- CoinGecko: Bitcoin e Ethereum em BRL e USD.
- Banco Central do Brasil (SGS): Selic, CDI anualizado, IPCA, INPC e PIB real anual.

O servidor mantém cache por 45 segundos e consulta os provedores em paralelo. Alguns provedores podem limitar requisições ou ficar temporariamente indisponíveis; nesse caso, o card correspondente exibe “—” até a próxima atualização.
