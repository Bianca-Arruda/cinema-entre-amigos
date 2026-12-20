# Cinema entre Amigos

<p align="center">   
<img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white">   
<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB"/>   
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />  
<img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white"/>   
<img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white"/>   
<img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white"/>   
<img src="https://img.shields.io/badge/WebRTC-333333?style=for-the-badge&logo=webrtc&logoColor=white"/>   
<img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white"/> 

</p>

Aplicação web desenvolvida para facilitar o compartilhamento de tela e áudio entre amigos, permitindo criar salas, convidar participantes e acompanhar transmissões em tempo real.

O projeto foi desenvolvido com o objetivo de reunir, em um único ambiente, recursos para organizar sessões online, compartilhar conteúdo com outras pessoas e conversar durante as transmissões.

## Funcionalidades

### Amigos
- Cadastro de amigos com nome e telefone.
- Edição e exclusão de contatos.
- Consulta da lista de amigos cadastrados.

### Salas
- Criação de salas instantâneas e agendadas.
- Seleção de amigos para participar de uma sala.
- Edição e exclusão de salas.
- Compartilhamento de links para entrada.
- Convites por WhatsApp.
- Entrada em salas por meio de links públicos.

### Transmissão
- Compartilhamento de tela ou janela do navegador.
- Transmissão de áudio, quando disponível no navegador.
- Comunicação em tempo real utilizando WebRTC.
- Sinalização entre os participantes por WebSocket.

### Chat
- Chat em tempo real durante as sessões.
- Troca de mensagens entre anfitrião e espectadores.
- Mensagens armazenadas temporariamente durante a sessão.
- Limpeza das mensagens ao encerrar a transmissão.

### Histórico
- Registro das sessões realizadas.
- Consulta dos detalhes de cada sessão.
- Visualização dos participantes e horários.
- Exclusão individual de registros.
- Limpeza do histórico.

### Configurações
- Controle de acesso do anfitrião por senha.
- Preferência para qualidade da transmissão.
- Opção para habilitar ou desabilitar o compartilhamento de áudio.
- Opção para reduzir as animações da interface.
- Consulta da conexão com o backend.

## Capturas de tela

### Dashboard

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="500" />
</p>

### Gerenciamento de amigos

<p align="center">
  <img src="docs/screenshots/amigos.png" width="500" />
</p>

### Criação de salas

<p align="center">
  <img src="docs/screenshots/criacao-salas.png" width="300" />
</p>

### Sala de transmissão

<p align="center">
  <img src="docs/screenshots/transmissao.png" width="200" />
</p>

### Histórico de sessões

<p align="center">
  <img src="docs/screenshots/historico.png" width="500" />
</p>

## Tecnologias utilizadas

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic

**Comunicação em tempo real**
- WebRTC
- WebSocket

**Banco de dados**
- SQLAlchemy com suporte ao banco configurado pela aplicação.

## Como executar o projeto

### Pré-requisitos

- Python 3.10 ou superior.
- Node.js e npm.
- Banco de dados compatível com a configuração do backend.

### 1. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO
```

Entre na pasta:

```bash
cd cinema-entre-amigos
```

### 2. Configurar o backend

Entre na pasta:

```bash
cd backend
```

Crie um ambiente virtual:

```bash
python -m venv venv
```

Ative o ambiente virtual no Windows:

```powershell
.\venv\Scripts\Activate
```

Instale as dependências:

```bash
pip install -r requirements.txt
```

Crie um arquivo `.env` na pasta `backend`, utilizando as variáveis necessárias:

```env
APP_NAME=Cinema entre Amigos
DATABASE_URL=sua_url_de_conexao
HOST_ACCESS_PASSWORD=sua_senha_de_anfitriao
```

Configure os valores de acordo com o ambiente utilizado.

Inicie o servidor:

```bash
python -m uvicorn app.main:app --reload
```

O backend ficará disponível em:

```text
http://127.0.0.1:8000
```

A documentação interativa da API pode ser acessada em:

```text
http://127.0.0.1:8000/docs
```

### 3. Configurar o frontend

Abra outro terminal e entre na pasta:

```bash
cd frontend
```

Instale as dependências:

```bash
npm install
```

Crie o arquivo `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O frontend ficará disponível em:

```text
http://localhost:3000
```

## Segurança e observações

O acesso às operações administrativas é protegido por uma senha de anfitrião validada pelo backend.

As rotas públicas de entrada nas salas disponibilizam apenas os dados necessários para os participantes, sem expor os telefones cadastrados.

A transmissão utiliza WebRTC, enquanto o WebSocket é responsável pela sinalização e comunicação do chat.

Para publicação em produção, é necessário configurar HTTPS, WebSocket, CORS e variáveis de ambiente. O compartilhamento de tela e áudio depende das permissões e dos recursos disponíveis no navegador.