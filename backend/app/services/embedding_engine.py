import logging
import numpy as np
from typing import List, Tuple, Optional

logger = logging.getLogger(__name__)


class EmbeddingEngine:
    _instance = None

    def __init__(self):
        self.engine_mode = "fastembed_cpu"
        self.model = None
        self.tfidf_vectorizer = None
        self._init_engine()

    def _init_engine(self):
        try:
            from fastembed import TextEmbedding

            self.model = TextEmbedding(
                model_name="sentence-transformers/all-MiniLM-L6-v2"
            )
            # Warm up with a simple probe
            list(self.model.embed(["probe"]))
            self.engine_mode = "fastembed_cpu"
            logger.info("FastEmbed ONNX engine loaded successfully on CPU.")
        except Exception as e:
            logger.warning(
                f"Failed to initialize FastEmbed ONNX engine ({e}). Falling back to TF-IDF."
            )
            self.engine_mode = "tfidf_fallback"
            self._init_tfidf()

    def _init_tfidf(self):
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer

            self.tfidf_vectorizer = TfidfVectorizer(
                ngram_range=(1, 2), stop_words="english"
            )
        except Exception as e:
            logger.error(f"Failed to initialize TF-IDF fallback: {e}")

    def embed_texts(self, texts: List[str]) -> Optional[np.ndarray]:
        if not texts:
            return np.empty((0, 384))
        if self.engine_mode == "fastembed_cpu" and self.model:
            try:
                embeddings = list(self.model.embed(texts))
                return np.array(embeddings)
            except Exception as e:
                logger.error(
                    f"FastEmbed embedding error: {e}. Switching to TF-IDF fallback."
                )
                self.engine_mode = "tfidf_fallback"
                self._init_tfidf()
        return None

    def compute_similarity(self, text_a: str, text_b: str) -> float:
        """
        Computes cosine similarity between two strings.
        Returns float in [0.0, 1.0].
        """
        if not text_a.strip() or not text_b.strip():
            return 0.0

        if self.engine_mode == "fastembed_cpu" and self.model:
            try:
                vecs = list(self.model.embed([text_a, text_b]))
                v1, v2 = np.array(vecs[0]), np.array(vecs[1])
                norm1 = np.linalg.norm(v1)
                norm2 = np.linalg.norm(v2)
                if norm1 == 0 or norm2 == 0:
                    return 0.0
                sim = float(np.dot(v1, v2) / (norm1 * norm2))
                return max(0.0, min(1.0, sim))
            except Exception as e:
                logger.error(f"Error computing FastEmbed similarity: {e}")
                self.engine_mode = "tfidf_fallback"
                self._init_tfidf()

        # Fallback to TF-IDF cosine similarity
        return self._compute_tfidf_similarity(text_a, text_b)

    def _compute_tfidf_similarity(self, text_a: str, text_b: str) -> float:
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity

            vec = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
            tfidf_mat = vec.fit_transform([text_a, text_b])
            sim = cosine_similarity(tfidf_mat[0:1], tfidf_mat[1:2])[0][0]
            return max(0.0, min(1.0, float(sim)))
        except Exception:
            # Fallback to simple Jaccard / token overlap
            tokens_a = set(text_a.lower().split())
            tokens_b = set(text_b.lower().split())
            if not tokens_a or not tokens_b:
                return 0.0
            intersection = tokens_a.intersection(tokens_b)
            union = tokens_a.union(tokens_b)
            return len(intersection) / len(union)

    def find_best_match(self, query: str, corpus: List[str]) -> Tuple[float, str]:
        """
        Finds the highest similarity score and corresponding text chunk from corpus.
        Returns (best_score, best_text).
        """
        if not corpus or not query.strip():
            return 0.0, ""

        if self.engine_mode == "fastembed_cpu" and self.model:
            try:
                all_texts = [query] + corpus
                embeddings = list(self.model.embed(all_texts))
                q_vec = np.array(embeddings[0])
                c_vecs = np.array(embeddings[1:])
                q_norm = np.linalg.norm(q_vec)
                c_norms = np.linalg.norm(c_vecs, axis=1)

                # Avoid division by zero
                zeros = (c_norms == 0) | (q_norm == 0)
                dots = np.dot(c_vecs, q_vec)
                sims = np.where(
                    zeros, 0.0, dots / (q_norm * np.where(c_norms == 0, 1.0, c_norms))
                )

                best_idx = int(np.argmax(sims))
                best_sim = float(sims[best_idx])
                return max(0.0, min(1.0, best_sim)), corpus[best_idx]
            except Exception as e:
                logger.error(f"Error in find_best_match with FastEmbed: {e}")
                self.engine_mode = "tfidf_fallback"

        # Fallback loop
        best_sim = 0.0
        best_text = ""
        for item in corpus:
            sim = self._compute_tfidf_similarity(query, item)
            if sim > best_sim:
                best_sim = sim
                best_text = item
        return best_sim, best_text


# Singleton
engine = None


def get_embedding_engine() -> EmbeddingEngine:
    global engine
    if engine is None:
        engine = EmbeddingEngine()
    return engine
