from llama_index.core.node_parser import SentenceSplitter


def chunk_text(text: str, chunk_size: int = 512, chunk_overlap: int = 100) -> list[str]:
    """
    Takes raw text and divides it in small overlapping fragments.

    Args:
        text (str): raw text to divide
        chunk_size (int): maximum number of tokens in one fragment
        chunk_overlap (int): number of overlapping tokens between fragments

    Returns:
        list[str]: list of clean text chunks
    """

    splitter = SentenceSplitter(chunk_size=chunk_size, chunk_overlap=chunk_overlap)

    chunks = splitter.split_text(text)

    return chunks
