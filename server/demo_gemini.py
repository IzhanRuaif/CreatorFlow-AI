"""Run from the repository root with python -m server.demo_gemini."""
import json
import os
from dotenv import load_dotenv
from ai import service


def main():
    load_dotenv()
    if not os.getenv("GEMINI_API_KEY"):
        raise SystemExit("Set GEMINI_API_KEY in the local .env file before running this demo.")
    passages = [
        "In April, the newsletter reached 840 readers.",
        "The design team launched a new logo in July.",
        "The newsletter reached 1,260 readers in August.",
    ]
    question = "How many people read the newsletter in August?"
    model = os.getenv("EMBED_MODEL", "gemini-embedding-001")
    vectors = service.embed(passages, "RETRIEVAL_DOCUMENT", model)
    query = service.embed([question], "RETRIEVAL_QUERY", model)
    faiss = service.vector_backend()
    if faiss:
        index = faiss.IndexFlatIP(vectors.shape[1])
        index.add(vectors)
        _, ids = index.search(query, 2)
        matches = ids[0]
    else:
        matches = (vectors @ query[0]).argsort()[::-1][:2]
    evidence = {f"Page {i+1}": passages[i] for i in matches}
    print("Retrieved", evidence)
    answer = service.generate("Answer with numerals and cite the page. Use only supplied evidence.",
                              json.dumps(dict(question=question, evidence=evidence)))
    print("Gemini answer", answer)
    if "1260" not in answer.replace(",", "").replace(" ", "") or "Page 3" not in evidence:
        raise SystemExit("Check the retrieved evidence and answer before using this result.")
    print(service.generate("Write a short LinkedIn update using only the supplied facts.",
                           " ".join(passages)))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        raise SystemExit(f"Demo failed ({type(exc).__name__}). Check key, model access and quota.") from None
