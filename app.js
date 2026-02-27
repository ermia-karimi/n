
/* =========================================================
   تنظیمات
========================================================= */

const stopWords = [
    "و", "در", "به", "از", "که", "را", "برای", "این", "آن", "با",
    "می", "شود", "شد", "است", "هم", "کرد", "کردن", "باشد"
];

const percentInputEl = document.getElementById("percent");
// const percentLabel = document.getElementById("percentLabel");
const pdfBtn = document.getElementById("pdfBtn");
const content = document.getElementById("content");
const mainPage = document.getElementById("mainPage");
const highlightPage = document.getElementById("highlightPage");
const inputText = document.getElementById("inputText");
const pdfFileInput = document.getElementById("pdfFile");

// percentInputEl.oninput = () => percentLabel.innerText = percentInputEl.value + "%";

const modeSlider = document.getElementById("modeSlider");
const modeLabel = document.getElementById("modeLabel");
const worker = new Worker("worker.js");

const modes = {
    1: "نکات مهم",
    2: "مرور سریع",
    3: "مرور",
    // 4: "مطالعه"
};

function updateModeUI(value) {
    modeLabel.textContent = modes[value];
}

modeSlider.addEventListener("input", function () {
    updateModeUI(this.value);
});

// مقدار اولیه
updateModeUI(modeSlider.value);


/* =========================================================
   اجرای پردازش با Worker
========================================================= */

function processText() {

    const text = inputText.value.trim();
    if (!text) {
        alert("متن وارد کن");
        return;
    }

    const mode = Number(modeSlider.value); // 👈 مود جدید

    const worker = new Worker("worker.js");
    worker.postMessage({ text, mode });

    worker.onmessage = function (e) {

        const { sentences, selected } = e.data;

        const selectedSet = new Set(selected.map(x => x.s));

        // برای شدت رنگ هنوز از score استفاده می‌کنیم
        const scores = selected.map(x => x.score);
        const maxScore = Math.max(...scores);
        const minScore = Math.min(...scores);
        const range = maxScore - minScore || 1;

        const levels = {};
        selected.forEach(x => {
            const rel = (x.score - minScore) / range;
            if (rel > 0.66) levels[x.s] = "high";
            else if (rel > 0.33) levels[x.s] = "medium";
            else levels[x.s] = "low";
        });

        render(sentences, selectedSet, levels);

        worker.terminate();
    };
}

// function processText() {
//     const text = document.getElementById("inputText").value;
//     const mode = parseInt(document.getElementById("modeSlider").value);

//     worker.postMessage({ text, mode });

//     worker.onmessage = function (e) {

//         const { sentences } = e.data;

//         renderHighlight(sentences);

//     };
// }


/* =========================================================
   رندر
========================================================= */

function render(sentences, set, levels) {

    content.innerHTML = sentences.map(s => {

        if (set.has(s)) {
            return `
            <div class="sentence highlight ${levels[s]}">
                ${s}
            </div>`;
        }

        return `<div class="sentence">${s}</div>`;

    }).join("");

    mainPage.style.display = "none";
    highlightPage.style.display = "block";

    preparePDFButton();
}


// function renderOutput(structured, flashcards) {

//     content.innerHTML = "";

//     if (structured.definitions?.length) {
//         content.innerHTML += "<h2>📘 تعاریف مهم</h2>";
//         structured.definitions.forEach(d => {
//             content.innerHTML += `<div class="sentence highlight high">${d}</div>`;
//         });
//     }

//     if (structured.classifications?.length) {
//         content.innerHTML += "<h2>📚 دسته‌بندی‌ها</h2>";
//         structured.classifications.forEach(c => {
//             content.innerHTML += `<div class="sentence highlight medium">${c}</div>`;
//         });
//     }

//     if (structured.causes?.length) {
//         content.innerHTML += "<h2>🔁 علت و نتیجه</h2>";
//         structured.causes.forEach(c => {
//             content.innerHTML += `<div class="sentence highlight medium">${c}</div>`;
//         });
//     }

//     if (structured.processes?.length) {
//         content.innerHTML += "<h2>⚙ مراحل</h2>";
//         structured.processes.forEach(p => {
//             content.innerHTML += `<div class="sentence highlight low">${p}</div>`;
//         });
//     }

//     if (flashcards?.length) {
//         content.innerHTML += "<h2>🧠 فلش‌کارت</h2>";
//         flashcards.forEach(card => {
//             content.innerHTML += `
//                 <div class="card">
//                     <div><b>سوال:</b> ${card.question}</div>
//                     <div style="opacity:.6"><b>پاسخ:</b> ${card.answer}</div>
//                 </div>
//             `;
//         });
//     }

//     mainPage.style.display = "none";
//     highlightPage.style.display = "block";

//     preparePDFButton();
// }


// function renderHighlight(sentences) {

//     const max = Math.max(...sentences.map(s => s.score));
//     const min = Math.min(...sentences.map(s => s.score));
//     const range = max - min || 1;

//     content.innerHTML = sentences.map(s => {

//         const relative = (s.score - min) / range;

//         let level = "";

//         if (relative > 0.66) level = "high";
//         else if (relative > 0.33) level = "medium";
//         else level = "low";

//         return `
//             <div class="sentence highlight ${level}">
//                 ${s.text}
//             </div>
//         `;

//     }).join("");

//     mainPage.style.display = "none";
//     highlightPage.style.display = "block";

//     preparePDFButton();
// }


/* =========================================================
   دکمه بازگشت
========================================================= */

// function goBack() {

//     highlightPage.style.display = "none";
//     mainPage.style.display = "block";

//     history.pushState({}, "", window.location.pathname);
//     content.innerHTML = "";
//     pdfBtn.style.display = "none";
// }


function goBack() {

    highlightPage.style.display = "none";
    mainPage.style.display = "block";

    content.innerHTML = "";
    pdfBtn.style.display = "none";

    // فقط textarea ریست شود
    inputText.value = "";

    history.pushState({}, "", window.location.pathname);
}






/* =========================================================
   PDF
========================================================= */

function loadPDFLibs(cb) {

    if (window.html2pdf) {
        cb();
        return;
    }

    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
    s.onload = cb;
    document.body.appendChild(s);
}

function preparePDFButton() {

    pdfBtn.style.display = "none";
    pdfBtn.disabled = false;
    pdfBtn.innerText = "باز کردن PDF";

    pdfBtn.onclick = () => loadPDFLibs(createPDF);
}

async function createPDF() {

    const opt = {
        margin: 0.6,
        filename: "nokta.pdf",
        html2canvas: { scale: 2 },
        pagebreak: { mode: ["avoid-all", "css"] },
        jsPDF: {
            unit: "in",
            format: "a4",
            orientation: "portrait"
        }
    };

    const blob = await html2pdf()
        .set(opt)
        .from(content)
        .outputPdf("blob");

    window.open(URL.createObjectURL(blob), "_blank");
}









// /* =========================================================
//    SHOW + HIGHLIGHT INSIDE PDF
// ========================================================= */

// const pdfViewer = document.createElement("div");
// pdfViewer.id = "pdfViewer";
// content.appendChild(pdfViewer);

// /* رندر PDF */

// async function renderPDFWithHighlight(file, selectedSet) {

//     pdfViewer.innerHTML = "";

//     const buffer = await file.arrayBuffer();

//     const pdf =
//         await pdfjsLib.getDocument({ data: buffer }).promise;

//     for (let i = 1; i <= pdf.numPages; i++) {

//         const page = await pdf.getPage(i);

//         const viewport = page.getViewport({ scale: 1.6 });

//         const pageDiv = document.createElement("div");
//         pageDiv.style.position = "relative";
//         pageDiv.style.marginBottom = "25px";

//         const canvas = document.createElement("canvas");
//         const ctx = canvas.getContext("2d");

//         canvas.width = viewport.width;
//         canvas.height = viewport.height;

//         pageDiv.appendChild(canvas);
//         pdfViewer.appendChild(pageDiv);

//         await page.render({
//             canvasContext: ctx,
//             viewport
//         }).promise;

//         /* TEXT LAYER */

//         const textLayerDiv = document.createElement("div");
//         textLayerDiv.style.position = "absolute";
//         textLayerDiv.style.left = 0;
//         textLayerDiv.style.top = 0;
//         textLayerDiv.style.width = "100%";
//         textLayerDiv.style.height = "100%";

//         pageDiv.appendChild(textLayerDiv);

//         const textContent =
//             await page.getTextContent();

//         pdfjsLib.renderTextLayer({
//             textContent,
//             container: textLayerDiv,
//             viewport,
//             textDivs: []
//         });

//         /* هایلایت */

//         setTimeout(() => {

//             const spans =
//                 textLayerDiv.querySelectorAll("span");

//             spans.forEach(span => {

//                 const txt = span.innerText.trim();

//                 selectedSet.forEach(sentence => {

//                     if (sentence.includes(txt) &&
//                         txt.length > 6) {

//                         span.style.background =
//                             "#9ce6ff";
//                         span.style.borderRadius = "4px";
//                         span.style.padding = "2px 4px";
//                     }
//                 });

//             });

//         }, 500);
//     }
// }
























































// /* =====================================================
//    تنظیمات اولیه
// ===================================================== */

// const stopWords = [
//     "و", "در", "به", "از", "که", "را", "برای", "این", "آن", "با",
//     "می", "شود", "شد", "است", "هم", "کرد", "کردن", "باشد"
// ];

// const percentInputEl = document.getElementById("percent");
// const percentLabel = document.getElementById("percentLabel");
// const inputText = document.getElementById("inputText");

// const mainPage = document.getElementById("mainPage");
// const highlightPage = document.getElementById("highlightPage");
// const content = document.getElementById("content");
// const pdfBtn = document.getElementById("pdfBtn");

// /* =====================================================
//    اسلایدر درصد
// ===================================================== */

// percentInputEl.oninput = () => {
//     percentLabel.innerText = percentInputEl.value + "%";
// };

// /* =====================================================
//    نرمال‌سازی متن
// ===================================================== */

// function normalize(text) {
//     return text
//         .replace(/[^\u0600-\u06FF\s.!؟]/g, " ")
//         .replace(/\s+/g, " ")
//         .trim();
// }

// /* =====================================================
//    جداسازی جملات
// ===================================================== */

// function splitSentences(text) {
//     return normalize(text)
//         .split(/(?<=[.!؟])/)
//         .map(s => s.trim())
//         .filter(Boolean);
// }

// /* =====================================================
//    استخراج کلمات مهم
// ===================================================== */

// function getWords(text) {
//     return normalize(text)
//         .split(" ")
//         .filter(w => w.length > 2 && !stopWords.includes(w));
// }

// /* =====================================================
//    اسکوردهی پیشرفته
// ===================================================== */

// function scoreSentences(sentences) {

//     const allWords = getWords(sentences.join(" "));
//     const freq = {};

//     allWords.forEach(w => {
//         freq[w] = (freq[w] || 0) + 1;
//     });

//     return sentences.map((s, i) => {

//         const words = getWords(s);

//         let score = 0;
//         words.forEach(w => score += freq[w] || 0);

//         // وزن طول جمله
//         score *= Math.log(words.length + 1);

//         // وزن جایگاه
//         const posWeight = 1 + (1 - i / sentences.length) * 0.3;
//         score *= posWeight;

//         return { s, score };
//     });
// }

// /* =====================================================
//    اجرای پردازش متن Paste
// ===================================================== */

// function processText() {

//     const text = inputText.value.trim();

//     if (!text) {
//         alert("متن وارد کن");
//         return;
//     }

//     const sentences = splitSentences(text);

//     let scored = scoreSentences(sentences)
//         .sort((a, b) => b.score - a.score);

//     const percent = percentInputEl.value / 100;
//     const target = Math.max(3, Math.floor(scored.length * percent));

//     let selected = scored.slice(0, target);

//     /* --- گسترش هوشمند --- */
//     const lastScore = selected[selected.length - 1].score;
//     const epsilon = lastScore * 0.85;

//     scored.forEach(x => {
//         if (x.score >= epsilon) selected.push(x);
//     });

//     selected = [...new Map(selected.map(x => [x.s, x])).values()];
//     const selectedSet = new Set(selected.map(x => x.s));

//     /* --- سطح‌بندی --- */
//     const maxScore = Math.max(...selected.map(x => x.score));
//     const minScore = Math.min(...selected.map(x => x.score));
//     const range = maxScore - minScore || 1;

//     const levels = {};

//     selected.forEach(x => {
//         const rel = (x.score - minScore) / range;

//         if (rel > 0.66) levels[x.s] = "high";
//         else if (rel > 0.33) levels[x.s] = "medium";
//         else levels[x.s] = "low";
//     });

//     render(sentences, selectedSet, levels);
// }

// /* =====================================================
//    رندر خروجی
// ===================================================== */

// function render(sentences, selectedSet, levels) {

//     content.innerHTML = sentences.map(s => {

//         if (selectedSet.has(s)) {
//             return `<div class="sentence highlight ${levels[s]}">${s}</div>`;
//         }

//         return `<div class="sentence">${s}</div>`;

//     }).join("");

//     mainPage.style.display = "none";
//     highlightPage.style.display = "block";
// }

// /* =====================================================
//    دکمه بازگشت — FIX کامل
// ===================================================== */

// function goBack() {

//     highlightPage.style.display = "none";
//     mainPage.style.display = "block";

//     // اسکرول برگرده بالا
//     window.scrollTo(0, 0);
// }

// /* =====================================================
//    PDF خروجی
// ===================================================== */

// async function createPDF() {

//     const opt = {
//         margin: 0.6,
//         filename: "nokta.pdf",
//         html2canvas: { scale: 2 },
//         jsPDF: { unit: "in", format: "a4", orientation: "portrait" }
//     };

//     const blob = await html2pdf()
//         .set(opt)
//         .from(content)
//         .outputPdf("blob");

//     window.open(URL.createObjectURL(blob), "_blank");
// }

// /* =====================================================
//    PDF → Text → Highlight
//    (آماده اگر بعداً input فعالش کنی)
// ===================================================== */

// async function extractTextFromPDF(file) {

//     const arrayBuffer = await file.arrayBuffer();
//     const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

//     let fullText = "";

//     for (let i = 1; i <= pdf.numPages; i++) {

//         const page = await pdf.getPage(i);
//         const textContent = await page.getTextContent();

//         const pageText = textContent.items
//             .map(item => item.str)
//             .join(" ");

//         fullText += " " + pageText;
//     }

//     return fullText;
// }

// async function processPDF(file) {

//     content.innerHTML = "⏳ در حال پردازش PDF ...";

//     const text = await extractTextFromPDF(file);

//     inputText.value = text;

//     processText();
// }

// /* =====================================================
//    اگر بعداً input PDF فعال شد
// ===================================================== */

// const pdfInput = document.getElementById("pdfFile");

// if (pdfInput) {

//     pdfInput.addEventListener("change", async e => {

//         const file = e.target.files[0];
//         if (!file) return;

//         if (file.type !== "application/pdf") {
//             alert("فقط PDF مجاز است");
//             return;
//         }

//         await processPDF(file);
//     });
// }

































































































































// /* =========================
//    تنظیمات زبانی
// ========================= */

// const stopWordsCore = new Set([
//     "و", "یا", "اما", "اگر", "زیرا", "چون", "پس", "بنابراین", "درنتیجه", "همچنین", "لیکن",
//     "که", "این", "آن", "اینکه", "آنکه", "چنین", "چنان", "همین", "همان",
//     "از", "به", "با", "بر", "برای", "بی", "تا", "در", "روی", "میان", "نزد",
//     "را", "ها", "های", "هایی", "ان", "ات",
//     "می", "نمی", "شود", "شد", "شده", "می‌شود", "می‌باشد", "باشد", "باشند",
//     "کرد", "کرده", "کردن", "می‌کند", "می‌کنند",
//     "است", "هست", "هستند", "نیست", "نیستند", "بوده",
//     "داشت", "دارد", "دارند",
//     "هر", "همه", "هیچ", "چند", "چندین", "بسیار", "خیلی", "کم", "زیاد",
//     "اول", "دوم", "سوم", "نخست", "آخر", "بعد", "قبل"
// ]);

// const lowWeightWords = new Set([
//     "فرایند", "فرآیند", "سیستم", "روش", "عامل", "عوامل", "نوع", "انواع",
//     "مفهوم", "اصطلاح", "تعریف", "معنی", "کاربرد",
//     "مقدار", "میزان", "عدد", "ارزش",
//     "زمان", "دوره", "مرحله", "مراحل",
//     "شکل", "تصویر", "نمودار", "جدول",
//     "رابطه", "ارتباط", "وابسته", "وابستگی",
//     "بررسی", "مطالعه", "تحلیل",
//     "ویژگی", "خصوصیت", "مشخصه"
// ]);

// const LOW_WEIGHT = 0.3;

// /* =========================
//    الگوهای جمله‌ای
// ========================= */

// const definitionPatterns = [
//     /عبارت\s+است\s+از/,
//     /به\s+.*\s+گفته\s+می‌شود/,
//     /به\s+نام\s+.*\s+شناخته\s+می‌شود/
// ];

// const conclusionPatterns = [
//     /بنابراین/,
//     /در\s+نتیجه/,
//     /پس/,
//     /به\s+همین\s+دلیل/
// ];

// const emphasisPatterns = [
//     /نکته/,
//     /توجه/,
//     /دقت/,
//     /مهم\s+است/,
//     /باید\s+توجه\s+داشت/
// ];

// /* =========================
//    UI
// ========================= */

// const percentInputEl = document.getElementById("percent");
// const percentLabel = document.getElementById("percentLabel");

// percentInputEl.oninput = () => {
//     percentLabel.innerText = percentInputEl.value + "%";
// };

// /* =========================
//    پردازش متن
// ========================= */

// function normalize(text) {
//     return text
//         .replace(/[^\u0600-\u06FF\s.!؟\n]/g, " ")
//         .replace(/\s+/g, " ")
//         .trim();
// }

// function splitSentences(text) {
//     return text
//         .split(/(?<=[.!؟])|\n+/)
//         .map(s => s.trim())
//         .filter(s => s.length > 5);
// }

// function getWords(sentence) {
//     return normalize(sentence)
//         .split(" ")
//         .filter(w => w.length > 2 && !stopWordsCore.has(w));
// }

// /* =========================
//    امتیازدهی
// ========================= */

// function sentenceBoost(sentence, score) {
//     let boosted = score;

//     if (definitionPatterns.some(p => p.test(sentence))) {
//         boosted *= 1.8;
//     }

//     if (conclusionPatterns.some(p => p.test(sentence))) {
//         boosted *= 1.4;
//     }

//     if (emphasisPatterns.some(p => p.test(sentence))) {
//         boosted *= 1.6;
//     }

//     return boosted;
// }

// function scoreSentences(sentences) {
//     const freq = {};

//     sentences.forEach(s => {
//         getWords(s).forEach(w => {
//             freq[w] = (freq[w] || 0) + 1;
//         });
//     });

//     return sentences.map(sentence => {
//         let score = 0;
//         const words = getWords(sentence);

//         words.forEach(w => {
//             let weight = freq[w] || 0;
//             if (lowWeightWords.has(w)) weight *= LOW_WEIGHT;
//             score += weight;
//         });

//         score *= Math.log(words.length + 1);
//         score = sentenceBoost(sentence, score);

//         return { sentence, score };
//     });
// }

// /* =========================
//    اجرای اصلی
// ========================= */

// function processText() {
//     const text = inputText.value.trim();
//     if (!text) {
//         alert("متن وارد کن");
//         return;
//     }

//     const percent = percentInputEl.value / 100;
//     const sentences = splitSentences(text);
//     const scored = scoreSentences(sentences);

//     scored.sort((a, b) => b.score - a.score);

//     const targetCount = Math.max(3, Math.floor(scored.length * percent));
//     let selected = scored.slice(0, targetCount);

//     const threshold = selected[selected.length - 1].score * 0.85;
//     scored.forEach(s => {
//         if (s.score >= threshold) selected.push(s);
//     });

//     selected = [...new Map(selected.map(s => [s.sentence, s])).values()];
//     const selectedSet = new Set(selected.map(s => s.sentence));

//     render(sentences, selectedSet);
// }

// /* =========================
//    رندر
// ========================= */

// function render(sentences, selectedSet) {
//     content.innerHTML = sentences.map(s => {
//         return `<div class="sentence ${selectedSet.has(s) ? "highlight" : ""}">${s}</div>`;
//     }).join("");

//     mainPage.style.display = "none";
//     highlightPage.style.display = "block";
// }

// /* =========================
//    بازگشت
// ========================= */

// function goBack() {
//     highlightPage.style.display = "none";
//     mainPage.style.display = "block";
// }













































// /* =========================
//    تنظیمات
// ========================= */
// const stopWords = [
//     "و", "در", "به", "از", "که", "را", "برای", "این", "آن", "با",
//     "می", "شود", "شد", "است", "هم", "کرد", "کردن", "باشد"
// ];

// const percentInputEl = document.getElementById("percent");
// const percentLabel = document.getElementById("percentLabel");
// const pdfBtn = document.getElementById("pdfBtn");

// percentInputEl.oninput = () => {
//     percentLabel.innerText = percentInputEl.value + "%";
// };

// /* =========================
//    PDF به عنوان ورودی
// ========================= */
// document.getElementById("pdfFile").addEventListener("change", async (e) => {
//     const file = e.target.files[0];
//     if (!file) return;

//     const arrayBuffer = await file.arrayBuffer();
//     const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;

//     let fullText = "";
//     for (let i = 1; i <= pdf.numPages; i++) {
//         const page = await pdf.getPage(i);
//         const textContent = await page.getTextContent();
//         const pageText = textContent.items.map(item => item.str).join(" ");
//         fullText += pageText + "\n";
//     }

//     // جایگزین متن textarea
//     inputText.value = fullText;
//     alert("متن PDF استخراج شد، حالا می‌توانید نکات را جدا کنید.");
// });

// /* =========================
//    پردازش متن
// ========================= */
// function normalize(text) {
//     return text
//         .replace(/[^\u0600-\u06FF\s.!؟]/g, " ")
//         .replace(/\s+/g, " ")
//         .trim();
// }

// function splitSentences(text) {
//     return text.split(/(?<=[.!؟])/).map(s => s.trim()).filter(Boolean);
// }

// function getWords(text) {
//     return normalize(text)
//         .split(" ")
//         .filter(w => w.length > 2 && !stopWords.includes(w));
// }

// function scoreSentences(sentences) {
//     const allWords = getWords(sentences.join(" "));
//     const freq = {};
//     allWords.forEach(w => freq[w] = (freq[w] || 0) + 1);

//     return sentences.map(s => {
//         const words = getWords(s);
//         let score = 0;
//         words.forEach(w => score += freq[w] || 0);
//         score *= Math.log(words.length + 1);
//         return { s, score };
//     });
// }

// /* =========================
//    اجرای الگوریتم
// ========================= */
// function processText() {
//     const text = inputText.value.trim();
//     if (!text) { alert("متن وارد کن"); return; }

//     const percent = percentInputEl.value / 100;
//     const sentences = splitSentences(text);
//     const scored = scoreSentences(sentences);

//     scored.sort((a, b) => b.score - a.score);

//     let target = Math.max(3, Math.floor(scored.length * percent));
//     let selected = scored.slice(0, target);

//     const lastScore = selected[selected.length - 1].score;
//     const epsilon = lastScore * 0.85;
//     scored.forEach(x => { if (x.score >= epsilon) selected.push(x) });

//     selected = [...new Map(selected.map(x => [x.s, x])).values()];

//     const selectedSet = new Set(selected.map(x => x.s));
//     render(sentences, selectedSet);
// }

// /* =========================
//    رندر
// ========================= */
// function render(sentences, selected) {
//     content.innerHTML = sentences.map(s => {
//         if (selected.has(s)) {
//             return `<div class="sentence highlight">${s}</div>`;
//         }
//         return `<div class="sentence">${s}</div>`;
//     }).join("");

//     mainPage.style.display = "none";
//     highlightPage.style.display = "block";

//     preparePDFButton();
// }

// function goBack() {
//     highlightPage.style.display = "none";
//     mainPage.style.display = "block";
// }

// /* =========================
//    PDF نکات
// ========================= */
// function preparePDFButton() {
//     pdfBtn.disabled = false;
//     pdfBtn.innerText = "باز کردن PDF";
//     pdfBtn.onclick = createPDF;
// }

// async function createPDF() {
//     const element = document.getElementById("content");
//     const blob = await html2pdf().from(element).outputPdf("blob");

//     if (window.Capacitor && window.Capacitor.isNativePlatform()) {
//         const base64 = await blobToBase64(blob);
//         const file = await window.Capacitor.Plugins.Filesystem.writeFile({
//             path: "nokta.pdf",
//             data: base64,
//             directory: window.Capacitor.Plugins.Filesystem.Directory.Cache
//         });

//         await window.Capacitor.openUrl({ url: file.uri });
//     } else {
//         const url = URL.createObjectURL(blob);
//         window.open(url, "_blank");
//     }
// }

// function blobToBase64(blob) {
//     return new Promise(resolve => {
//         const reader = new FileReader();
//         reader.onloadend = () => resolve(reader.result.split(',')[1]);
//         reader.readAsDataURL(blob);
//     });
// }
