from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient

from finance_rag.config import QDRANT_URL, QDRANT_API_KEY, COLLECTION_NAME
from finance_rag.indexing.embeddings import embeddings

QDRANT_TIMEOUT = 120


def get_vectorstore(langchain_docs: list = None) -> QdrantVectorStore:
    client = QdrantClient(
        url=QDRANT_URL,
        api_key=QDRANT_API_KEY,
        timeout=QDRANT_TIMEOUT,
    )

    collection_exists = client.collection_exists(COLLECTION_NAME)

    if not collection_exists:
        if not langchain_docs:
            raise ValueError(
                f"Collection '{COLLECTION_NAME}' doesn't exist "
                "and no documents were provided to create it."
            )

        print("Creating collection and embedding documents...")

        return QdrantVectorStore.from_documents(
            documents=langchain_docs,
            embedding=embeddings,
            url=QDRANT_URL,
            api_key=QDRANT_API_KEY,
            collection_name=COLLECTION_NAME,
            timeout=QDRANT_TIMEOUT,
        )

    store = QdrantVectorStore.from_existing_collection(
        embedding=embeddings,
        url=QDRANT_URL,
        api_key=QDRANT_API_KEY,
        collection_name=COLLECTION_NAME,
        timeout=QDRANT_TIMEOUT,
    )

    if langchain_docs:
        print(f"Adding {len(langchain_docs)} documents...")
        store.add_documents(langchain_docs)

    return store