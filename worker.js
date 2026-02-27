// /* =========================================================
//    Worker - Hybrid TextRank (Full)
// ========================================================= */

// /* StopWords پیشرفته فارسی */
// const stopWords = [
//     "و", "یا", "اما", "ولی", "بلکه", "زیرا", "بنابراین", "پس",
//     "در", "به", "از", "تا", "برای", "با", "بر", "بین", "بدون", "مثل",
//     "این", "آن", "ای", "همان", "چنین", "همچنین",
//     "من", "تو", "او", "ما", "شما", "آنها", "وی", "ایشان",
//     "است", "هست", "بود", "بودند", "باشد", "هستم",
//     "هستند", "می", "شود", "شد", "شده", "می‌شود", "کرد",
//     "کرده", "می‌کند", "کنند", "کردن", "خواهد", "خواهند",
//     "بسیار", "خیلی", "زیاد", "کم", "هم", "نیز", "همه",
//     "یک", "دو", "سه", "چند", "هر", "هیچ"
// ];

// /* Normalize */
// function normalize(text) {
//     return text
//         .replace(/[^\u0600-\u06FF\s.!؟]/g, " ")
//         .replace(/\s+/g, " ")
//         .trim();
// }

// function splitSentences(text) {
//     return normalize(text)
//         .split(/(?<=[.!؟])/)
//         .map(s => s.trim())
//         .filter(Boolean);
// }

// function getWords(text) {
//     return normalize(text)
//         .split(" ")
//         .filter(w => w.length > 2 && !stopWords.includes(w));
// }

// /* TF-IDF */
// function computeTFIDF(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const df = {};
//     docs.forEach(words => new Set(words).forEach(w => df[w] = (df[w] || 0) + 1));

//     return docs.map(words => {
//         const tf = {};
//         words.forEach(w => tf[w] = (tf[w] || 0) + 1);
//         let score = 0;
//         words.forEach(w => {
//             const idf = Math.log(docs.length / (df[w] || 1));
//             score += tf[w] * idf;
//         });
//         return score;
//     });
// }

// /* Cosine Similarity */
// function buildFreqMap(words) {
//     const map = {};
//     for (let w of words) map[w] = (map[w] || 0) + 1;
//     return map;
// }

// function cosineSim(a, b) {
//     let dot = 0, na = 0, nb = 0;
//     for (let w in a) { na += a[w] * a[w]; if (b[w]) dot += a[w] * b[w]; }
//     for (let w in b) { nb += b[w] * b[w]; }
//     return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
// }

// /* Similarity Matrix */
// function buildMatrix(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const freqDocs = docs.map(d => buildFreqMap(d));
//     const n = docs.length;
//     const matrix = Array(n).fill(0).map(() => Array(n).fill(0));
//     for (let i = 0; i < n; i++) {
//         for (let j = i + 1; j < n; j++) {
//             const sim = cosineSim(freqDocs[i], freqDocs[j]);
//             matrix[i][j] = sim;
//             matrix[j][i] = sim;
//         }
//     }
//     return { matrix, docs };
// }

// /* PageRank */
// function pageRank(matrix, d = 0.85, iter = 25) {
//     const n = matrix.length;
//     let ranks = Array(n).fill(1 / n);
//     for (let k = 0; k < iter; k++) {
//         const newRanks = Array(n).fill((1 - d) / n);
//         for (let i = 0; i < n; i++) {
//             for (let j = 0; j < n; j++) {
//                 if (matrix[j][i] === 0) continue;
//                 const outSum = matrix[j].reduce((a, b) => a + b, 0);
//                 if (!outSum) continue;
//                 newRanks[i] += d * (matrix[j][i] / outSum) * ranks[j];
//             }
//         }
//         ranks = newRanks;
//     }
//     return ranks;
// }

// /* Keyword Boost */
// function getTopKeywords(freq, limit = 10) {
//     return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, limit).map(x => x[0]);
// }

// function keywordBoost(words, keywords) {
//     let boost = 0;
//     words.forEach(w => { if (keywords.includes(w)) boost += 2; });
//     return boost;
// }

// /* Position + Length */
// function positionWeight(i, total) {
//     if (i < total * 0.2) return 1.25;
//     if (i > total * 0.8) return 1.15;
//     return 1;
// }

// function lengthWeight(len) {
//     const ideal = 12;
//     return 1 / (1 + Math.abs(len - ideal) / ideal);
// }

// /* Redundancy Filter */
// function filterRedundant(selected, docs, threshold = 0.7) {
//     const result = [];
//     selected.forEach(s => {
//         const wordsA = docs[s.index];
//         const tooSimilar = result.some(r => {
//             const wordsB = docs[r.index];
//             return cosineSim(wordsA, wordsB) > threshold;
//         });
//         if (!tooSimilar) result.push(s);
//     });
//     return result;
// }

// /* Hybrid TextRank */
// function hybridTextRank(sentences) {
//     const { matrix, docs } = buildMatrix(sentences);
//     const ranks = pageRank(matrix);
//     const tfidf = computeTFIDF(sentences);
//     const allWords = docs.flat();
//     const freq = {};
//     allWords.forEach(w => freq[w] = (freq[w] || 0) + 1);
//     const keywords = getTopKeywords(freq, 10);

//     return sentences.map((s, i) => {
//         const words = docs[i];
//         const rankScore = ranks[i];
//         const tfidfScore = tfidf[i];
//         const posWeight = positionWeight(i, sentences.length);
//         const lenWeightVal = lengthWeight(words.length);
//         const keyBoost = keywordBoost(words, keywords);
//         const score = (rankScore * 2) + (tfidfScore * 1.5) + keyBoost;
//         return { s, score: score * posWeight * lenWeightVal, index: i };
//     });
// }

// /* ================= Process Text ================= */
// onmessage = function (e) {
//     const { text, percent } = e.data;
//     if (!text) return;
//     const sentences = splitSentences(text);
//     let scored = hybridTextRank(sentences);
//     scored.sort((a, b) => b.score - a.score);
//     const target = Math.max(3, Math.floor(scored.length * percent));
//     let selected = scored.slice(0, target);
//     selected = filterRedundant(selected, sentences.map(s => buildFreqMap(getWords(s))));
//     postMessage({ sentences, selected });
// };









































// /* =========================================================
//    Worker.js - Adaptive Smart TextRank with True Importance Levels
// ========================================================= */

// const stopWords = [
//     "و", "یا", "اما", "ولی", "بلکه", "زیرا", "بنابراین", "پس",
//     "در", "به", "از", "تا", "برای", "با", "بر", "بین", "بدون", "مثل",
//     "این", "آن", "ای", "همان", "چنین", "همچنین",
//     "من", "تو", "او", "ما", "شما", "آنها", "وی", "ایشان",
//     "است", "هست", "بود", "بودند", "باشد", "هستم",
//     "هستند", "می", "شود", "شد", "شده", "می‌شود", "کرد",
//     "کرده", "می‌کند", "کنند", "کردن", "خواهد", "خواهند",
//     "بسیار", "خیلی", "زیاد", "کم", "هم", "نیز", "همه",
//     "یک", "دو", "سه", "چند", "هر", "هیچ"
// ];

// // الگوهای structural
// const importantPatterns = [
//     /^در نتیجه/, /^بنابراین/, /^به طور خلاصه/, /^نکته مهم/,
//     /^در واقع/, /^هدف/, /^تعریف/, /^مهم است/, /^قابل توجه/, /^نکته کلیدی/
// ];

// const WEIGHTS = {
//     pagerank: 0.35,
//     tfidf: 0.30,
//     keyword: 0.20,
//     structural: 0.15
// };

// function normalizeText(text) {
//     return text.replace(/[^\u0600-\u06FF\s.!؟0-9]/g, " ").replace(/\s+/g, " ").trim();
// }

// function splitSentences(text) {
//     return normalizeText(text).split(/(?<=[.!؟])/).map(s => s.trim()).filter(Boolean);
// }

// function getWords(text) {
//     return normalizeText(text).split(" ").filter(w => w.length > 2 && !stopWords.includes(w));
// }

// function buildFreqMap(words) {
//     const map = {};
//     for (let w of words) map[w] = (map[w] || 0) + 1;
//     return map;
// }

// function cosineSim(a, b) {
//     let dot = 0, na = 0, nb = 0;
//     for (let w in a) { na += a[w] * a[w]; if (b[w]) dot += a[w] * a[w]; }
//     for (let w in b) nb += b[w] * b[w];
//     return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
// }

// function structuralBoost(sentence) {
//     return importantPatterns.some(p => p.test(sentence)) ? 1 : 0;
// }

// function computeTFIDF(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const df = {};
//     docs.forEach(words => new Set(words).forEach(w => df[w] = (df[w] || 0) + 1));
//     return docs.map(words => {
//         const tf = {}; words.forEach(w => tf[w] = (tf[w] || 0) + 1);
//         let score = 0; words.forEach(w => score += tf[w] * Math.log(docs.length / (df[w] || 1)));
//         return score;
//     });
// }

// function pageRank(matrix, d = 0.85, iter = 25) {
//     const n = matrix.length;
//     let ranks = Array(n).fill(1 / n);
//     for (let k = 0; k < iter; k++) {
//         const newRanks = Array(n).fill((1 - d) / n);
//         for (let i = 0; i < n; i++) {
//             for (let j = 0; j < n; j++) {
//                 if (matrix[j][i] === 0) continue;
//                 const outSum = matrix[j].reduce((a, b) => a + b, 0);
//                 if (!outSum) continue;
//                 newRanks[i] += d * (matrix[j][i] / outSum) * ranks[j];
//             }
//         }
//         ranks = newRanks;
//     }
//     return ranks;
// }

// function buildMatrix(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const freqDocs = docs.map(d => buildFreqMap(d));
//     const n = docs.length;
//     const matrix = Array(n).fill(0).map(() => Array(n).fill(0));
//     for (let i = 0; i < n; i++) {
//         for (let j = i + 1; j < n; j++) {
//             const sim = cosineSim(freqDocs[i], freqDocs[j]);
//             matrix[i][j] = sim; matrix[j][i] = sim;
//         }
//     }
//     return { matrix, docs, freqDocs };
// }

// function normalizeScores(arr) {
//     const max = Math.max(...arr);
//     const min = Math.min(...arr);
//     return arr.map(x => (x - min) / (max - min || 1));
// }

// function lengthWeight(sentence) {
//     const words = getWords(sentence).length;
//     const ideal = 12;
//     return 1 / (1 + Math.abs(words - ideal) / ideal);
// }

// function getTopKeywords(freq, limitPercent = 0.2) {
//     const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
//     const limit = Math.max(10, Math.floor(sorted.length * limitPercent));
//     return sorted.slice(0, limit).map(x => x[0]);
// }

// function hybridTextRank(sentences) {
//     const { matrix, docs, freqDocs } = buildMatrix(sentences);
//     const ranks = pageRank(matrix);
//     const tfidf = computeTFIDF(sentences);
//     const normRanks = normalizeScores(ranks);
//     const normTfidf = normalizeScores(tfidf);

//     const allWords = docs.flat();
//     const freq = {}; allWords.forEach(w => freq[w] = (freq[w] || 0) + 1);
//     const keywords = getTopKeywords(freq, 0.2);
//     const keywordRaw = docs.map(words => words.filter(w => keywords.includes(w)).length);
//     const normKeyword = normalizeScores(keywordRaw);

//     return sentences.map((s, i) => {
//         let score = WEIGHTS.pagerank * normRanks[i] + WEIGHTS.tfidf * normTfidf[i] + WEIGHTS.keyword * normKeyword[i];
//         if (structuralBoost(s)) score += WEIGHTS.structural;
//         return { s, score: score * lengthWeight(s), index: i };
//     });
// }

// // دسته‌بندی adaptive
// function categorizeImportance(scored) {
//     const scores = scored.map(x => x.score);
//     const max = Math.max(...scores);
//     const min = Math.min(...scores);
//     const highThreshold = max * 0.65;   // adaptive
//     const medThreshold = max * 0.35;
//     return scored.map(x => {
//         let level;
//         if (x.score >= highThreshold) level = 'high';
//         else if (x.score >= medThreshold) level = 'medium';
//         else level = 'low';
//         return { ...x, level };
//     });
// }

// // انتخاب جملات بدون حذف جملات مهم واقعی
// function selectMMR(scored, freqDocs, takeCount, lambda = 0.85) {
//     const selected = []; const remaining = [...scored];
//     while (selected.length < takeCount && remaining.length) {
//         let bestIdx = 0; let bestMMR = -Infinity;
//         for (let i = 0; i < remaining.length; i++) {
//             const candidate = remaining[i];
//             const maxSim = selected.length === 0 ? 0 : Math.max(...selected.map(s => cosineSim(freqDocs[s.index], freqDocs[candidate.index])));
//             const mmrScore = lambda * candidate.score - (1 - lambda) * maxSim;
//             if (mmrScore > bestMMR) { bestMMR = mmrScore; bestIdx = i; bestMMR = mmrScore; }
//         }
//         selected.push(remaining[bestIdx]);
//         remaining.splice(bestIdx, 1);
//     }
//     return selected;
// }

// // Worker
// onmessage = function (e) {
//     const { text, mode } = e.data;
//     if (!text) return;

//     const sentences = splitSentences(text);
//     if (sentences.length === 0) { postMessage({ sentences: [], selected: [] }); return; }

//     let scored = hybridTextRank(sentences);
//     scored = categorizeImportance(scored); // adaptive High/Medium/Low

//     let takeSentences;
//     switch (mode) {
//         case 1: // نکات مهم: فقط High واقعی
//             takeSentences = scored.filter(x => x.level === 'high');
//             break;
//         case 2: // مرور سریع: High + Medium واقعی
//             takeSentences = scored.filter(x => x.level === 'high' || x.level === 'medium');
//             break;
//         case 3: // مرور: High + Medium + Low (Low خیلی بی‌اهمیت حذف شود)
//             takeSentences = scored.filter(x => x.level !== 'low' || x.score > 0.1);
//             break;
//         case 4: // مطالعه: همه
//             takeSentences = [...scored];
//             break;
//         default:
//             takeSentences = scored.filter(x => x.level === 'high' || x.level === 'medium');
//     }

//     // ترتیب descending بر اساس score
//     takeSentences.sort((a, b) => b.score - a.score);

//     // MMR redundancy
//     const freqDocs = sentences.map(s => buildFreqMap(getWords(s)));
//     const selected = selectMMR(takeSentences, freqDocs, takeSentences.length, 0.85);

//     postMessage({ sentences, selected });
// };






















// /* =========================================================
//    Worker.js - Adaptive Smart TextRank v6
//    نکات مهم واقعی + مرور سریع دقیق + MMR هوشمند
// ========================================================= */

// const stopWords = [
//     "و", "یا", "اما", "ولی", "بلکه", "زیرا", "بنابراین", "پس",
//     "در", "به", "از", "تا", "برای", "با", "بر", "بین", "بدون", "مثل",
//     "این", "آن", "ای", "همان", "چنین", "همچنین",
//     "من", "تو", "او", "ما", "شما", "آنها", "وی", "ایشان",
//     "است", "هست", "بود", "بودند", "باشد", "هستم",
//     "هستند", "می", "شود", "شد", "شده", "می‌شود", "کرد",
//     "کرده", "می‌کند", "کنند", "کردن", "خواهد", "خواهند",
//     "بسیار", "خیلی", "زیاد", "کم", "هم", "نیز", "همه",
//     "یک", "دو", "سه", "چند", "هر", "هیچ"
// ];

// const importantPatterns = [
//     /^در نتیجه/, /^بنابراین/, /^به طور خلاصه/, /^نکته مهم/,
//     /^در واقع/, /^هدف/, /^تعریف/, /^مهم است/, /^قابل توجه/, /^نکته کلیدی/
// ];

// const WEIGHTS = {
//     pagerank: 0.35,
//     tfidf: 0.30,
//     keyword: 0.20,
//     structural: 0.15
// };

// /* ----------------- Utilities ----------------- */
// function normalizeText(text) {
//     return text.replace(/[^\u0600-\u06FF\s.!؟0-9]/g, " ").replace(/\s+/g, " ").trim();
// }

// function splitSentences(text) {
//     return normalizeText(text).split(/(?<=[.!؟])/).map(s => s.trim()).filter(Boolean);
// }

// function getWords(text) {
//     return normalizeText(text).split(" ").filter(w => w.length > 2 && !stopWords.includes(w));
// }

// function buildFreqMap(words) {
//     const map = {};
//     for (let w of words) map[w] = (map[w] || 0) + 1;
//     return map;
// }

// function cosineSim(a, b) {
//     let dot = 0, na = 0, nb = 0;
//     for (let w in a) { na += a[w] * a[w]; if (b[w]) dot += a[w] * a[w]; }
//     for (let w in b) nb += b[w] * b[w];
//     return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
// }

// function structuralBoost(sentence) {
//     return importantPatterns.some(p => p.test(sentence)) ? 1 : 0;
// }

// function computeTFIDF(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const df = {};
//     docs.forEach(words => new Set(words).forEach(w => df[w] = (df[w] || 0) + 1));
//     return docs.map(words => {
//         const tf = {}; words.forEach(w => tf[w] = (tf[w] || 0) + 1);
//         let score = 0; words.forEach(w => score += tf[w] * Math.log(docs.length / (df[w] || 1)));
//         return score;
//     });
// }

// function pageRank(matrix, d = 0.85, iter = 25) {
//     const n = matrix.length;
//     let ranks = Array(n).fill(1 / n);
//     for (let k = 0; k < iter; k++) {
//         const newRanks = Array(n).fill((1 - d) / n);
//         for (let i = 0; i < n; i++) {
//             for (let j = 0; j < n; j++) {
//                 if (matrix[j][i] === 0) continue;
//                 const outSum = matrix[j].reduce((a, b) => a + b, 0);
//                 if (!outSum) continue;
//                 newRanks[i] += d * (matrix[j][i] / outSum) * ranks[j];
//             }
//         }
//         ranks = newRanks;
//     }
//     return ranks;
// }

// function buildMatrix(sentences) {
//     const docs = sentences.map(s => getWords(s));
//     const freqDocs = docs.map(d => buildFreqMap(d));
//     const n = docs.length;
//     const matrix = Array(n).fill(0).map(() => Array(n).fill(0));
//     for (let i = 0; i < n; i++) {
//         for (let j = i + 1; j < n; j++) {
//             const sim = cosineSim(freqDocs[i], freqDocs[j]);
//             matrix[i][j] = sim; matrix[j][i] = sim;
//         }
//     }
//     return { matrix, docs, freqDocs };
// }

// function normalizeScores(arr) {
//     const max = Math.max(...arr);
//     const min = Math.min(...arr);
//     return arr.map(x => (x - min) / (max - min || 1));
// }

// function lengthWeight(sentence) {
//     const words = getWords(sentence).length;
//     const ideal = 12;
//     return 1 / (1 + Math.abs(words - ideal) / ideal);
// }

// function getTopKeywords(freq, limitPercent = 0.2) {
//     const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
//     const limit = Math.max(10, Math.floor(sorted.length * limitPercent));
//     return sorted.slice(0, limit).map(x => x[0]);
// }

// /* ----------------- Hybrid Scoring ----------------- */
// function hybridTextRank(sentences) {
//     const { matrix, docs, freqDocs } = buildMatrix(sentences);
//     const ranks = pageRank(matrix);
//     const tfidf = computeTFIDF(sentences);
//     const normRanks = normalizeScores(ranks);
//     const normTfidf = normalizeScores(tfidf);

//     const allWords = docs.flat();
//     const freq = {}; allWords.forEach(w => freq[w] = (freq[w] || 0) + 1);
//     const keywords = getTopKeywords(freq, 0.2);
//     const keywordRaw = docs.map(words => words.filter(w => keywords.includes(w)).length);
//     const normKeyword = normalizeScores(keywordRaw);

//     return sentences.map((s, i) => {
//         const structural = structuralBoost(s);
//         const keywordCount = keywordRaw[i];
//         let score = WEIGHTS.pagerank * normRanks[i] + WEIGHTS.tfidf * normTfidf[i] + WEIGHTS.keyword * normKeyword[i];
//         if (structural) score += WEIGHTS.structural;
//         return { s, score: score * lengthWeight(s), index: i, structural, keywordCount };
//     });
// }

// /* ----------------- Categorize Importance ----------------- */
// function categorizeImportance(scored) {
//     const scores = scored.map(x => x.score);
//     const max = Math.max(...scores);
//     const highThreshold = max * 0.55;
//     const medThreshold = max * 0.25;
//     return scored.map(x => {
//         if (x.score >= highThreshold && (x.structural || x.keywordCount > 0)) x.level = 'high';
//         else if (x.score >= medThreshold && (x.structural || x.keywordCount > 0)) x.level = 'medium';
//         else x.level = 'low';
//         return x;
//     });
// }

// /* ----------------- Selective MMR ----------------- */
// function selectMMR(scored, freqDocs, takeCount, lambda = 0.85) {
//     const selected = []; const remaining = [...scored];
//     while (selected.length < takeCount && remaining.length) {
//         let bestIdx = 0; let bestMMR = -Infinity;
//         for (let i = 0; i < remaining.length; i++) {
//             const candidate = remaining[i];
//             const maxSim = selected.length === 0 ? 0 : Math.max(...selected.map(s => cosineSim(freqDocs[s.index], freqDocs[candidate.index])));
//             const mmrScore = lambda * candidate.score - (1 - lambda) * maxSim;
//             if (mmrScore > bestMMR) { bestMMR = mmrScore; bestIdx = i; bestMMR = mmrScore; }
//         }
//         selected.push(remaining[bestIdx]);
//         remaining.splice(bestIdx, 1);
//     }
//     return selected;
// }

// /* ----------------- Worker Entry ----------------- */
// onmessage = function (e) {
//     const { text, mode } = e.data;
//     if (!text) return;
//     const sentences = splitSentences(text);
//     if (sentences.length === 0) { postMessage({ sentences: [], selected: [] }); return; }

//     let scored = hybridTextRank(sentences);
//     scored = categorizeImportance(scored);

//     const freqDocs = sentences.map(s => buildFreqMap(getWords(s)));
//     let takeSentences;

//     switch (mode) {
//         case 1: // 🔥 نکات مهم: فقط High واقعی
//             takeSentences = scored.filter(x => x.level === 'high');
//             break;
//         case 2: // ⚡ مرور سریع: High + Medium واقعی (Low حذف)
//             takeSentences = scored.filter(x => x.level === 'high' || x.level === 'medium');
//             break;
//         case 3: // 📘 مرور: High + Medium + Low نسبی
//             takeSentences = scored.filter(x => x.level !== 'low' || x.score > 0.1);
//             break;
//         case 4: // 📖 مطالعه: همه
//             takeSentences = [...scored];
//             break;
//         default:
//             takeSentences = scored.filter(x => x.level === 'high' || x.level === 'medium');
//     }

//     const selected = selectMMR(takeSentences, freqDocs, takeSentences.length, 0.85);
//     postMessage({ sentences, selected });
// };










// ================================================================================================================================================================================================================================================================================================================================================================================================================================================================================================












/* =========================================================
   Worker.js - Adaptive Smart TextRank v7
   سه مود: نکات مهم، مرور سریع، مرور
========================================================= */

const stopWords = [
    "و", "یا", "اما", "ولی", "بلکه", "زیرا", "بنابراین", "پس",
    "در", "به", "از", "تا", "برای", "با", "بر", "بین", "بدون", "مثل",
    "این", "آن", "ای", "همان", "چنین", "همچنین",
    "من", "تو", "او", "ما", "شما", "آنها", "وی", "ایشان",
    "است", "هست", "بود", "بودند", "باشد", "هستم",
    "هستند", "می", "شود", "شد", "شده", "می‌شود", "کرد",
    "کرده", "می‌کند", "کنند", "کردن", "خواهد", "خواهند",
    "بسیار", "خیلی", "زیاد", "کم", "هم", "نیز", "همه",
    "یک", "دو", "سه", "چند", "هر", "هیچ"
];

const importantPatterns = [
    /^در نتیجه/, /^بنابراین/, /^به طور خلاصه/, /^نکته مهم/,
    /^در واقع/, /^هدف/, /^تعریف/, /^مهم است/, /^قابل توجه/, /^نکته کلیدی/
];

const WEIGHTS = {
    pagerank: 0.35,
    tfidf: 0.30,
    keyword: 0.20,
    structural: 0.15
};

/* ----------------- Utilities ----------------- */
function normalizeText(text) {
    return text.replace(/[^\u0600-\u06FF\s.!؟0-9]/g, " ").replace(/\s+/g, " ").trim();
}

function splitSentences(text) {
    return normalizeText(text).split(/(?<=[.!؟])/).map(s => s.trim()).filter(Boolean);
}

function getWords(text) {
    return normalizeText(text).split(" ").filter(w => w.length > 2 && !stopWords.includes(w));
}

function buildFreqMap(words) {
    const map = {};
    for (let w of words) map[w] = (map[w] || 0) + 1;
    return map;
}

function cosineSim(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (let w in a) { na += a[w] * a[w]; if (b[w]) dot += a[w] * a[w]; }
    for (let w in b) nb += b[w] * b[w];
    return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

function structuralBoost(sentence) {
    return importantPatterns.some(p => p.test(sentence)) ? 1 : 0;
}

function computeTFIDF(sentences) {
    const docs = sentences.map(s => getWords(s));
    const df = {};
    docs.forEach(words => new Set(words).forEach(w => df[w] = (df[w] || 0) + 1));
    return docs.map(words => {
        const tf = {}; words.forEach(w => tf[w] = (tf[w] || 0) + 1);
        let score = 0; words.forEach(w => score += tf[w] * Math.log(docs.length / (df[w] || 1)));
        return score;
    });
}

function pageRank(matrix, d = 0.85, iter = 25) {
    const n = matrix.length;
    let ranks = Array(n).fill(1 / n);
    for (let k = 0; k < iter; k++) {
        const newRanks = Array(n).fill((1 - d) / n);
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (matrix[j][i] === 0) continue;
                const outSum = matrix[j].reduce((a, b) => a + b, 0);
                if (!outSum) continue;
                newRanks[i] += d * (matrix[j][i] / outSum) * ranks[j];
            }
        }
        ranks = newRanks;
    }
    return ranks;
}

function buildMatrix(sentences) {
    const docs = sentences.map(s => getWords(s));
    const freqDocs = docs.map(d => buildFreqMap(d));
    const n = docs.length;
    const matrix = Array(n).fill(0).map(() => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const sim = cosineSim(freqDocs[i], freqDocs[j]);
            matrix[i][j] = sim; matrix[j][i] = sim;
        }
    }
    return { matrix, docs, freqDocs };
}

function normalizeScores(arr) {
    const max = Math.max(...arr);
    const min = Math.min(...arr);
    return arr.map(x => (x - min) / (max - min || 1));
}

function lengthWeight(sentence) {
    const words = getWords(sentence).length;
    const ideal = 12;
    return 1 / (1 + Math.abs(words - ideal) / ideal);
}

function getTopKeywords(freq, limitPercent = 0.2) {
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    const limit = Math.max(10, Math.floor(sorted.length * limitPercent));
    return sorted.slice(0, limit).map(x => x[0]);
}

/* ----------------- Hybrid Scoring ----------------- */
function hybridTextRank(sentences) {
    const { matrix, docs, freqDocs } = buildMatrix(sentences);
    const ranks = pageRank(matrix);
    const tfidf = computeTFIDF(sentences);
    const normRanks = normalizeScores(ranks);
    const normTfidf = normalizeScores(tfidf);

    const allWords = docs.flat();
    const freq = {}; allWords.forEach(w => freq[w] = (freq[w] || 0) + 1);
    const keywords = getTopKeywords(freq, 0.2);
    const keywordRaw = docs.map(words => words.filter(w => keywords.includes(w)).length);
    const normKeyword = normalizeScores(keywordRaw);

    return sentences.map((s, i) => {
        const structural = structuralBoost(s);
        const keywordCount = keywordRaw[i];
        let score = WEIGHTS.pagerank * normRanks[i] + WEIGHTS.tfidf * normTfidf[i] + WEIGHTS.keyword * normKeyword[i];
        if (structural) score += WEIGHTS.structural;
        return { s, score: score * lengthWeight(s), index: i, structural, keywordCount };
    });
}

/* ----------------- Categorize Importance ----------------- */
function categorizeImportance(scored) {
    const scores = scored.map(x => x.score);
    const max = Math.max(...scores);
    const highThreshold = max * 0.55;
    const medThreshold = max * 0.25;
    return scored.map(x => {
        if (x.score >= highThreshold && (x.structural || x.keywordCount > 0)) x.level = 'high';
        else if (x.score >= medThreshold && (x.structural || x.keywordCount > 0)) x.level = 'medium';
        else x.level = 'low';
        return x;
    });
}

/* ----------------- Selective MMR ----------------- */
function selectMMR(scored, freqDocs, takeCount, lambda = 0.85) {
    const selected = []; const remaining = [...scored];
    while (selected.length < takeCount && remaining.length) {
        let bestIdx = 0; let bestMMR = -Infinity;
        for (let i = 0; i < remaining.length; i++) {
            const candidate = remaining[i];
            const maxSim = selected.length === 0 ? 0 : Math.max(...selected.map(s => cosineSim(freqDocs[s.index], freqDocs[candidate.index])));
            const mmrScore = lambda * candidate.score - (1 - lambda) * maxSim;
            if (mmrScore > bestMMR) { bestMMR = mmrScore; bestIdx = i; bestMMR = mmrScore; }
        }
        selected.push(remaining[bestIdx]);
        remaining.splice(bestIdx, 1);
    }
    return selected;
}

/* ----------------- Worker Entry ----------------- */
onmessage = function (e) {
    const { text, mode } = e.data;
    if (!text) return;
    const sentences = splitSentences(text);
    if (sentences.length === 0) { postMessage({ sentences: [], selected: [] }); return; }

    let scored = hybridTextRank(sentences);
    scored = categorizeImportance(scored);

    const freqDocs = sentences.map(s => buildFreqMap(getWords(s)));
    let takeSentences;

    switch (mode) {
        case 1: // 🔥 نکات مهم - نسخه حرفه‌ای بدون بک‌اند

            const sorted = [...scored].sort((a, b) => b.score - a.score);
            const topCount = Math.ceil(sorted.length * 0.3);
            const topIndexes = sorted.slice(0, topCount).map(x => x.index);

            takeSentences = scored.filter(x => {

                const corePatterns = /شاخه‌ای از|هدف اصلی|در نتیجه|نکته مهم|یکی از چالش‌های|یکی از مهم‌ترین|به طور خلاصه|تعریف می‌شود|تقسیم می‌شود/;

                const explanatoryPatterns = /زمانی که|به عنوان مثال|برای مثال|در مقابل|به عبارت دیگر/;

                if (explanatoryPatterns.test(x.s)) return false;

                if (corePatterns.test(x.s)) return true;

                if (topIndexes.includes(x.index)) return true;

                return false;
            });

            break;

        // case 2: // ⚡ مرور سریع - اسکلت مفهومی خالص

        //     const highSentences = scored.filter(x => x.level === 'high');

        //     const structuralMedium = scored.filter(x =>
        //         x.level === 'medium' &&
        //         /هدف|نتیجه|در نتیجه|تقسیم|دسته|کاربرد|چالش|اهمیت|نقش|به طور خلاصه/.test(x.s)
        //     );

        //     const removePatterns = /زمانی که|رخ می دهد که|به عنوان مثال|برای مثال|در یادگیری|در این روش|مدل با استفاده|سیستم های|می تواند|می توانند/;
        //     takeSentences = [...highSentences, ...structuralMedium]
        //         .filter(x => !removePatterns.test(x.s));

        //     break;

        case 2: // ⚡ مرور سریع - نسخه متعادل حرفه‌ای

            const sortedAll = [...scored].sort((a, b) => b.score - a.score);

            const highSentences = scored.filter(x => x.level === 'high');

            const mediumCandidates = scored
                .filter(x => x.level === 'medium')
                .sort((a, b) => b.score - a.score);

            const mediumTakeCount = Math.ceil(mediumCandidates.length * 0.3);
            const selectedMedium = mediumCandidates.slice(0, mediumTakeCount);

            const explanatoryPatterns = /زمانی که|به عنوان مثال|برای مثال|در مقابل|به عبارت دیگر/;

            takeSentences = [...highSentences, ...selectedMedium]
                .filter(x => !explanatoryPatterns.test(x.s));

            break;

        case 3: // 📘 مرور
            takeSentences = scored.filter(x => x.level !== 'low' || x.score > 0.1);
            break;

        default:
            takeSentences = scored.filter(x => x.level === 'high' || x.level === 'medium');
    }

    const selected = selectMMR(takeSentences, freqDocs, takeSentences.length, 0.85);
    postMessage({ sentences, selected });
};











































// /* =========================================
//    Worker حرفه‌ای هایلایت متن فارسی
// ========================================= */

// const stopWords = [
//     "و", "در", "به", "از", "که", "را", "برای", "این", "آن", "با",
//     "می", "شود", "شد", "است", "هم", "کرد", "کردن", "باشد"
// ];

// /* ===============================
//    Utility
// =============================== */

// function normalize(text) {
//     return text
//         .replace(/ي/g, "ی")
//         .replace(/ك/g, "ک")
//         .replace(/[^\u0600-\u06FF0-9\s\.\:\n]/g, "");
// }

// function splitSentences(text) {
//     return text
//         .split(/[\.\!\؟\n]+/)
//         .map(s => s.trim())
//         .filter(s => s.length > 20); // حذف جمله‌های کوتاه
// }

// function tokenize(sentence) {
//     return sentence
//         .split(/\s+/)
//         .map(w => w.trim())
//         .filter(w => w && !stopWords.includes(w));
// }

// /* ===============================
//    TF-IDF
// =============================== */

// function computeTF(sentences) {
//     return sentences.map(s => {
//         const words = tokenize(s);
//         const tf = {};
//         words.forEach(w => {
//             tf[w] = (tf[w] || 0) + 1;
//         });
//         return tf;
//     });
// }

// function computeIDF(allTF) {
//     const df = {};
//     allTF.forEach(tf => {
//         Object.keys(tf).forEach(w => {
//             df[w] = (df[w] || 0) + 1;
//         });
//     });

//     const N = allTF.length;
//     const idf = {};

//     Object.keys(df).forEach(w => {
//         idf[w] = Math.log(N / (1 + df[w]));
//     });

//     return idf;
// }

// /* ===============================
//    Structural Scoring
// =============================== */

// function structuralBoost(sentence, index, total) {

//     let boost = 0;

//     // جملات ابتدایی متن مهم‌تر
//     if (index < 2) boost += 2;

//     // تعریف‌ها
//     if (sentence.includes("عبارت است از")) boost += 3;
//     if (sentence.includes("تعریف می‌شود")) boost += 3;

//     // دسته‌بندی
//     if (sentence.includes("به دو دسته") ||
//         sentence.includes("به سه دسته"))
//         boost += 2;

//     // وجود :
//     if (sentence.includes(":"))
//         boost += 1.5;

//     // خیلی طولانی نباشد
//     if (sentence.length > 350)
//         boost -= 1;

//     return boost;
// }

// /* ===============================
//    Scoring
// =============================== */

// function scoreSentences(sentences) {

//     const tfs = computeTF(sentences);
//     const idf = computeIDF(tfs);

//     return sentences.map((s, i) => {

//         const tf = tfs[i];
//         let score = 0;

//         Object.keys(tf).forEach(w => {
//             score += tf[w] * (idf[w] || 0);
//         });

//         score += structuralBoost(s, i, sentences.length);

//         return {
//             index: i,
//             s,
//             score
//         };
//     });
// }

// /* ===============================
//    Selection by Mode
// =============================== */

// function selectByMode(scored, mode) {

//     const sorted = [...scored].sort((a, b) => b.score - a.score);

//     let percent;

//     switch (mode) {
//         case 1: percent = 0.2; break;   // نکات مهم
//         case 2: percent = 0.35; break;  // مرور سریع
//         case 3: percent = 0.5; break;   // مرور
//         default: percent = 0.3;
//     }

//     const count = Math.max(1, Math.ceil(sorted.length * percent));

//     return sorted.slice(0, count);
// }

// /* ===============================
//    Worker Entry
// =============================== */

// onmessage = function (e) {

//     const { text, mode } = e.data;

//     const clean = normalize(text);
//     const sentences = splitSentences(clean);

//     const scored = scoreSentences(sentences);
//     const selected = selectByMode(scored, mode);

//     postMessage({
//         sentences,
//         selected
//     });
// };


























// /* =========================================
//    StopWords
// ========================================= */

// const stopWords = [
//     "و", "در", "به", "از", "که", "را", "برای", "این", "آن", "با",
//     "می", "شود", "شد", "است", "هم", "کرد", "کردن", "باشد",
//     "اما", "یا", "اگر", "پس", "زیرا", "تا", "بر", "روی", "های"
// ];

// /* =========================================
//    ابزارهای پایه
// ========================================= */

// function splitSentences(text) {
//     return text
//         .replace(/\n+/g, " ")
//         .split(/[\.\!\؟\!]/)
//         .map(s => s.trim())
//         .filter(s => s.length > 15);
// }

// function getWords(sentence) {
//     return sentence
//         .replace(/[^\u0600-\u06FF\s]/g, "")
//         .split(/\s+/)
//         .filter(w => w.length > 2 && !stopWords.includes(w));
// }

// /* =========================================
//    تشخیص نوع جمله
// ========================================= */

// function detectType(sentence) {

//     if (/مثال|برای مثال|نمونه|فرض کنید/.test(sentence))
//         return "example";

//     if (/است|میباشد|عبارت است از/.test(sentence))
//         return "definition";

//     if (/ویژگی|دارای|مهم‌ترین/.test(sentence))
//         return "feature";

//     return "explain";
// }

// /* =========================================
//    شباهت جمله‌ها
// ========================================= */

// function similarity(a, b) {
//     const wa = new Set(getWords(a));
//     const wb = new Set(getWords(b));
//     const inter = [...wa].filter(x => wb.has(x));
//     return inter.length / (wa.size + wb.size || 1);
// }

// /* =========================================
//    ساخت ماتریس
// ========================================= */

// function buildMatrix(sentences) {
//     const n = sentences.length;
//     const matrix = Array(n).fill(0).map(() => Array(n).fill(0));

//     for (let i = 0; i < n; i++) {
//         for (let j = 0; j < n; j++) {
//             if (i !== j) {
//                 matrix[i][j] = similarity(sentences[i], sentences[j]);
//             }
//         }
//     }
//     return matrix;
// }

// /* =========================================
//    PageRank ساده
// ========================================= */

// function pageRank(matrix, d = 0.85, iterations = 20) {

//     const n = matrix.length;
//     let ranks = Array(n).fill(1 / n);

//     for (let k = 0; k < iterations; k++) {
//         let newRanks = Array(n).fill((1 - d) / n);

//         for (let i = 0; i < n; i++) {
//             let sum = matrix[i].reduce((a, b) => a + b, 0);

//             for (let j = 0; j < n; j++) {
//                 if (matrix[i][j] !== 0) {
//                     newRanks[j] += d * (ranks[i] * (matrix[i][j] / (sum || 1)));
//                 }
//             }
//         }
//         ranks = newRanks;
//     }

//     return ranks;
// }

// /* =========================================
//    تشخیص مفهوم محوری
// ========================================= */

// function detectMainConcept(sentences) {
//     const freq = {};
//     sentences.forEach(s => {
//         getWords(s).forEach(w => {
//             freq[w] = (freq[w] || 0) + 1;
//         });
//     });

//     const sorted = Object.entries(freq)
//         .sort((a, b) => b[1] - a[1]);

//     return sorted.length ? sorted[0][0] : null;
// }

// /* =========================================
//    امتیاز امتحانی
// ========================================= */

// function examScore(sentence, type) {
//     let score = 0;

//     if (type === "definition") score += 0.3;
//     if (type === "feature") score += 0.25;
//     if (type === "example") score -= 0.2;

//     if (/مهم|نکته|علت|نتیجه|پیامد/.test(sentence))
//         score += 0.2;

//     return score;
// }

// /* =========================================
//    امتیازدهی نهایی
// ========================================= */

// function scoreSentences(sentences) {

//     const mainConcept = detectMainConcept(sentences);

//     const matrix = buildMatrix(sentences);
//     const ranks = pageRank(matrix);
//     const maxRank = Math.max(...ranks);

//     return sentences.map((s, i) => {

//         const type = detectType(s);
//         const baseScore = ranks[i] / (maxRank || 1);
//         const examBoost = examScore(s, type);

//         let conceptBoost = 0;

//         if (mainConcept && s.includes(mainConcept))
//             conceptBoost += 0.25;

//         if (mainConcept) {
//             const featurePattern = new RegExp(`${mainConcept}.*است`);
//             if (featurePattern.test(s))
//                 conceptBoost += 0.3;
//         }

//         return {
//             text: s,
//             index: i,
//             type,
//             score: baseScore + examBoost + conceptBoost
//         };
//     });
// }

// /* =========================================
//    فلش‌کارت
// ========================================= */

// function generateFlashcards(selected) {

//     return selected.map(s => {
//         return {
//             question: "این جمله درباره چه مفهومی صحبت می‌کند؟",
//             answer: s.text
//         };
//     });
// }

// /* =========================================
//    Worker Entry
// ========================================= */

// self.onmessage = function (e) {

//     const { text, mode } = e.data;

//     const sentences = splitSentences(text);

//     if (!sentences.length) {
//         self.postMessage({
//             structured: [],
//             flashcards: [],
//             raw: []
//         });
//         return;
//     }

//     let scored = scoreSentences(sentences);

//     // مود 2 = مرور سریع (حذف مثال)
//     if (mode === 2) {
//         scored = scored.filter(s => s.type !== "example");
//     }

//     scored.sort((a, b) => b.score - a.score);

//     let percent = 0.5;
//     if (mode === 1) percent = 0.4;
//     if (mode === 2) percent = 0.3;
//     if (mode === 3) percent = 0.6;

//     const limit = Math.max(1, Math.floor(scored.length * percent));

//     self.postMessage({
//         sentences: scored
//     });
// };