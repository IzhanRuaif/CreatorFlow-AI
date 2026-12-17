# 🚀 CreatorFlow AI

> **Run locally** · [Setup and testing](docs/setup.md) · [Deployment notes](docs/deployment.md)
>
> Local mode supports PDF uploads, page-numbered keyword search and draft templates. Gemini powers generative writing and semantic answers when configured. The default development database is SQLite. Docker Compose uses PostgreSQL. Cloud deployment is manual.

**CreatorFlow AI** is a full-stack AI-powered content creation platform that enables users to generate high-quality content, interact with uploaded PDF documents using Retrieval-Augmented Generation (RAG), and manage their AI-generated content through a modern web interface.

The project demonstrates the integration of modern web development with Generative AI technologies, showcasing full-stack application development, secure authentication, vector search, and cloud-ready deployment.

---

## ✨ Features

* 🔐 Secure User Authentication (JWT)
* ✍️ AI-Powered Content Generation

  * Blog Ideas
  * LinkedIn Posts
  * Product Descriptions
  * Email Drafts
* 📄 PDF Document Upload
* 💬 AI Chat with Uploaded Documents (RAG)
* 🧠 Semantic Search using FAISS
* 📝 Content & Chat History
* 👤 User Profile Management
* 📱 Responsive User Interface
* 🐳 Dockerized Application
* ☁️ Cloud Deployment Ready

---

## 🛠️ Tech Stack

### Frontend

* React.js
* TypeScript
* Vite
* Tailwind CSS
* React Router
* Axios

### Backend

* FastAPI
* Python
* SQLAlchemy
* Alembic
* JWT Authentication
* Pydantic

### Artificial Intelligence

* Google Gemini API
* LangChain
* FAISS (Vector Database)
* Prompt Engineering
* Retrieval-Augmented Generation (RAG)

### Database

* PostgreSQL

### DevOps & Deployment

* Docker
* Docker Compose
* AWS EC2
* GitHub Actions
* Nginx

---

## 📂 Project Structure

```text
CreatorFlow-AI/
│
├── client/          # React Frontend
├── server/          # FastAPI Backend
├── ai/              # AI Services, LangChain & RAG
├── docs/            # Documentation
├── docker/          # Docker Configuration
├── uploads/         # Uploaded Documents
├── generated/       # Generated Content
└── README.md
```

---

## 🏗️ System Architecture

```text
                React + TypeScript
                        │
                   REST API
                        │
                FastAPI Backend
                        │
        ┌───────────────┼────────────────┐
        │               │                │
 PostgreSQL        Gemini API       LangChain
        │                                │
        └───────────────FAISS────────────┘
```

---

## 🗄️ Database Design

### Users

* User information
* Authentication details

### Documents

* Uploaded PDF metadata
* Storage information

### Content History

* Generated AI content
* Prompt history
* Timestamps

### Chat History

* User questions
* AI responses
* Linked document references

---

## 🔗 API Modules

### Authentication

* User Registration
* User Login
* JWT Authentication

### AI Content

* Generate Content
* Save Generated Content
* Retrieve History

### Documents

* Upload PDF
* List Documents

### RAG

* Ask Questions
* Retrieve Context
* Generate AI Response

### Profile

* View Profile
* Update Profile

---

## 🤖 AI Workflow

```text
User Input
     │
     ▼
Prompt Processing
     │
     ▼
Gemini API
     │
     ▼
Generated Content
     │
     ├────────────► Save to PostgreSQL
     │
     └────────────► Display to User
```

### RAG Workflow

```text
Upload PDF
     │
     ▼
Extract Text
     │
     ▼
Chunk Documents
     │
     ▼
Generate Embeddings
     │
     ▼
Store in FAISS
     │
     ▼
User Question
     │
     ▼
Retrieve Relevant Chunks
     │
     ▼
Gemini API
     │
     ▼
Answer with Context
```

---

## 🔒 Security

* JWT-based Authentication
* Password Hashing
* Protected API Routes
* Environment Variables
* Input Validation
* Secure File Upload Handling

---

## 🎯 Learning Outcomes

This project demonstrates:

* Full-Stack Application Development
* REST API Design
* Authentication & Authorization
* Database Modeling
* Generative AI Integration
* Retrieval-Augmented Generation (RAG)
* Vector Search using FAISS
* Prompt Engineering
* Docker Containerization
* Cloud Deployment Fundamentals
* Clean Software Architecture

---

## 🚀 Future Enhancements

* Multi-file Document Chat
* Markdown Export
* PDF & DOCX Export
* AI Prompt Templates
* Speech-to-Text Integration
* Multi-language Support
* Advanced Search & Filters

---

## 📜 License

This project is developed for educational and portfolio purposes.

---

## 👨‍💻 Author

**Mohammed Izhan**

Integrated M.Tech – Software Engineering
VIT Vellore

Interested in Full Stack Development, Artificial Intelligence, Backend Engineering, and Cloud Technologies.
