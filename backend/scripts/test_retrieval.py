
from services.rag_service import (
    retrieve_relevant_chunks,
    format_retrieved_context,
    get_knowledge_sources,
    MIN_SIMILARITY
)


TEST_QUESTIONS = [
    "Who is the director of Suveetu?",
    "What are the five content pillars?",
    "What is the story behind Suveetu?",
    "Who handles cinematography?",
    "Explain Python decorators.",
    "How does photosynthesis work?",
    "What is the capital of Japan?",
    "Hi"
]


def test_question(question):
    print("\n" + "=" * 55)
    print(f"QUESTION: {question}")
    print("=" * 55)

    chunks = retrieve_relevant_chunks(
        question=question,
        top_k=5
    )

    if not chunks:
        print("\nNo sufficiently relevant knowledge found.")
        return

    print(f"\nAccepted chunks: {len(chunks)}")
    print(f"Minimum similarity: {MIN_SIMILARITY}")

    for index, chunk in enumerate(chunks, start=1):
        print(f"\nResult {index}")
        print(f"Source: {chunk['source']}")
        print(f"Similarity: {chunk['similarity']:.4f}")
        print(f"Content:\n{chunk['content']}")

    print("\nSOURCE DOCUMENTS")

    for source in get_knowledge_sources(chunks):
        print(f"- {source}")

    print("\nFORMATTED CONTEXT")
    print(format_retrieved_context(chunks))


def main():
    print("\nSUVEETU RAG RELEVANCE EVALUATION")
    print(f"Minimum similarity: {MIN_SIMILARITY}")

    while True:
        print("\n1. Run predefined tests")
        print("2. Enter your own question")
        print("3. Exit")

        choice = input("\nChoose an option: ").strip()

        if choice == "1":
            for question in TEST_QUESTIONS:
                test_question(question)

        elif choice == "2":
            question = input("\nEnter question: ").strip()

            if question:
                test_question(question)

        elif choice == "3":
            print("Testing completed.")
            break

        else:
            print("Invalid option. Try again.")


if __name__ == "__main__":
    main()
