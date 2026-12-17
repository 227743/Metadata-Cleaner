<div align="center">

# Metadata Cleaner

**See and remove the hidden data in your photos, PDFs, Office documents and videos, entirely in your browser.**

No upload · No server · No install · Works offline

![MIT licence](https://img.shields.io/badge/licence-MIT-C28138)
![No build step](https://img.shields.io/badge/build-none-191817)
![Works offline](https://img.shields.io/badge/works-offline-047857)
![Plain HTML, CSS, JS](https://img.shields.io/badge/stack-HTML%20·%20CSS%20·%20JS-2B579A)

[English](#english) · [العربية](#العربية)

<img src="docs/screenshot-en.png" alt="Metadata Cleaner start page" width="860">

</div>

---

## English

### Why

Files carry more than what you see in them. A photo can store the GPS location where it was taken and the phone that took it. A PDF often names its author and the apps that made it, and may still contain earlier versions of itself. A Word file can hold the name of everyone who commented on it and folder paths from the author's computer, including their username.

Metadata Cleaner shows you all of it with the actual values, then gives you a clean copy of the file without it.

<div align="center">
<img src="docs/results-en.png" alt="Results for a photo, a PDF and a Word file" width="860">
</div>

### Features

- **Shows real values**, not just "metadata found": coordinates, camera model, author names, dates, paths, XMP and IPTC fields.
- **Shows what was hidden.** You can open hidden preview images, photos embedded in documents and earlier saved versions of a PDF.
- **Doesn't re-encode.** Photos and videos keep their exact quality; photos keep their orientation.
- **Checks its own work.** Every clean copy is inspected again, and anything left is listed.
- **Handles many files at once**, with "Download all" as a zip.
- **Arabic and English**, right-to-left and left-to-right, dark and light themes.
- **Private by design.** Files are read in the browser and never sent anywhere. The page makes no network requests.

### Quick start

1. Download or clone this folder.
2. Open `index.html` in your browser.
3. Drop your files in, review what was found, and download the clean copies.

That's it. There is nothing to install or build, and no internet connection is needed. It runs straight from `file://`; if you'd rather host it, any static file server works.

### Supported files

| Type | Formats | What gets removed | What stays |
|---|---|---|---|
| **Photos** | JPG, PNG, WebP, HEIC, AVIF | GPS location, camera make, model and serial number, capture and edit dates, editing software, author, copyright, description, hidden preview images, XMP, IPTC, comments, content credentials (C2PA), extra embedded images (depth or HDR maps) | The image itself, its orientation and colour profile |
| **PDF** | PDF | Author, title, subject, keywords, creator and producer apps, dates, XMP, document ID, application data, names and dates on comments, metadata of embedded photos, **earlier versions saved inside the file** | Every page, exactly as it looks |
| **Office** | DOCX, XLSX, PPTX | Author, last editor, company, manager, template, total editing time, revision count, custom properties, names and dates on comments and tracked changes, account IDs, folder paths, editing session IDs (rsids), metadata of embedded photos | The content, comments and tracked changes themselves (with the names replaced by "Author") |
| **Video** | MP4, MOV, M4V | GPS location, device make and model, recording dates, software, app-specific tags | The video and audio, untouched |

### How it works

For each file the tool reads the bytes, detects the real format (not the extension), lists every hidden detail, writes a clean copy and then inspects that copy again.

- **JPEG:** metadata segments (APP1–APP15 except colour data, comments) and anything after the image are dropped. A minimal EXIF holding only the orientation is written back so the photo stays upright.
- **PNG and WebP:** text, EXIF, XMP, time and C2PA chunks are dropped; the image data is copied as is.
- **HEIC, AVIF, MP4 and MOV:** metadata boxes are blanked *in place*, so no offsets move and nothing is re-encoded. Videos are read in slices, so even very long ones are never loaded into memory whole.
- **PDF:** rebuilt with [pdf-lib](https://github.com/Hopding/pdf-lib). Metadata is removed and every object no longer used by the document is dropped, which also removes earlier saved versions.
- **Office:** the file is unzipped with [fflate](https://github.com/101arrowz/fflate), its properties and XML parts are cleaned, embedded photos are cleaned, and it is zipped again with neutral timestamps.

### The "Cleaned by" tag

Every clean copy gets exactly **one** tag saying it was cleaned: `Software` in photos, `Producer` in PDFs, "Last modified by" in Office files and the encoder tag in videos. The tool tells you when it adds it and never counts it as leftover metadata.

Change it or switch it off at the top of `js/app.js`:

```js
const CONFIG = {
    // The one tag written into every clean copy. Set to '' to add nothing.
    mark: 'Cleaned by saeed.my',
};
```

### Privacy

- Files are processed in your browser's memory and never uploaded.
- The page loads nothing from the internet: libraries, icons and fonts all ship in this folder. You can check it in your browser's developer tools (Network tab) or simply use it offline.
- The only thing it stores is your language and theme choice, in `localStorage` (`mc-lang`, `mc-theme`).
- Closing the page clears everything.

### Limits

- **Not supported:** password-protected or restricted PDFs, old Office formats (`.doc`, `.xls`, `.ppt`; save them as `.docx`, `.xlsx`, `.pptx` first), WebM and other formats not listed above.
- **Digitally signed PDFs** lose their signature, as with any change to a signed file. Clean before signing.
- **Size:** photos, PDFs and Office files up to 512 MB (they are processed in memory). Videos of any length, as long as their index is under 256 MB.
- **Visible content stays.** Faces, street signs or names typed in a document are part of the content, not metadata.
- **PDF version preview** uses the browser's built-in PDF viewer. Mobile browsers without one (such as Chrome on Android) can open the version in a new tab or download it instead.
- **Browsers:** current Chrome, Edge, Firefox and Safari (Chrome/Edge 111+, Firefox 113+, Safari 16.2+).

### Project layout

```
MetadataCleaner/
├── index.html               the page, its templates and the file-type icons
├── css/style.css            all styles: themes, layout, right-to-left
├── js/
│   ├── i18n.js              Arabic and English text
│   ├── cleaner.js           the engine: one class per format, plus Cleaner (dispatch)
│   └── app.js               the interface and the settings (CONFIG)
├── vendor/
│   ├── pdf-lib.min.js       PDF reading and writing, loaded only when a PDF is added
│   ├── fflate.min.js        zip, for Office files and "Download all"
│   ├── tabler-icons.css     the icons the page uses, font embedded
│   └── licenses/            licences of the bundled libraries
├── docs/                    screenshots for this README
├── LICENSE
└── README.md
```

### Contributing

The code is plain JavaScript with no build step: edit a file and reload the page.

- **A new file format:** add a class to `js/cleaner.js` with `is(bytes)`, `inspect(bytes)` (returning `{ found }`) and `clean(bytes, mark)`, then route it in `Cleaner.run()`. Findings are `{ k, v, rows, media }`, where `k` is a key of `labels` in `js/i18n.js`.
- **A new kind of finding:** add its key, label and icon to `labels` in both languages.
- **Text:** all copy lives in `js/i18n.js`; keep the keys identical in both languages.
- **Checking results:** compare a file before and after with [ExifTool](https://exiftool.org): `exiftool -a -G1 file.jpg`.

Bug reports and pull requests are welcome.

### Licence

[MIT](LICENSE). Bundled libraries keep their own licences (all MIT): [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1, [fflate](https://github.com/101arrowz/fflate) 0.8.4 and [Tabler Icons](https://tabler.io/icons) 3.49.0. Product names and icons shown for file types belong to their owners.

Made by [Saeed](https://saeed.my).

---

## العربية

<div dir="rtl">

### لماذا هذه الأداة

تحمل الملفات أكثر مما يظهر فيها. فقد تخزّن الصورة موقع GPS الذي التُقطت فيه والهاتف الذي التقطها، وكثيرًا ما يتضمن ملف PDF اسم مؤلفه والبرامج التي أُنشئ بها، وقد يحتفظ بنسخ سابقة منه. أما ملف Word فقد يحمل أسماء كل من علّق عليه ومسارات مجلدات من جهاز كاتبه، بما فيها اسم المستخدم.

يعرض لك **منظّف البيانات المخفية** كل ذلك بقيمه الفعلية، ثم يمنحك نسخة نظيفة من الملف دونه.

<div align="center">
<img src="docs/screenshot-ar.png" alt="الصفحة الرئيسية لمنظّف البيانات المخفية" width="860">
</div>

### المزايا

- **يعرض القيم الفعلية**، لا مجرد "عُثر على بيانات": الإحداثيات، وطراز الكاميرا، وأسماء المؤلفين، والتواريخ، والمسارات، وحقول XMP وIPTC.
- **يُريك ما كان مخفيًا**: يمكنك فتح صور المعاينة المخفية، والصور المضمّنة في المستندات، والنسخ السابقة المحفوظة داخل ملف PDF.
- **لا يعيد ترميز الملفات**: تحتفظ الصور ومقاطع الفيديو بجودتها كما هي، وتحتفظ الصور باتجاهها.
- **يتحقق من عمله**: تُفحص كل نسخة منظفة مرة أخرى، ويُعرض أي شيء تبقّى فيها.
- **يعالج عدة ملفات دفعة واحدة**، مع إمكانية تنزيلها كلها في ملف zip.
- **بالعربية والإنجليزية**، من اليمين إلى اليسار ومن اليسار إلى اليمين، بمظهرين داكن وفاتح.
- **يحفظ خصوصيتك**: تُقرأ الملفات داخل المتصفح ولا تُرسل إلى أي مكان، ولا تُجري الصفحة أي طلب عبر الشبكة.

<div align="center">
<img src="docs/results-ar.png" alt="نتائج صورة وملف PDF وملف Word" width="860">
</div>

### التشغيل

1. نزّل هذا المجلد أو انسخه.
2. افتح الملف `index.html` في المتصفح.
3. أضف ملفاتك، واطّلع على ما عُثر عليه، ثم نزّل النسخ المنظفة.

لا شيء غير ذلك: لا تثبيت، ولا بناء، ولا حاجة إلى الإنترنت. تعمل الأداة مباشرة من المجلد، ويمكن استضافتها على أي خادم ملفات ثابتة إن رغبت.

### الملفات المدعومة

| النوع | الصيغ | ما يُزال |
|---|---|---|
| **الصور** | JPG وPNG وWebP وHEIC وAVIF | موقع GPS، والشركة المصنّعة للكاميرا وطرازها ورقمها التسلسلي، وتواريخ الالتقاط والتعديل، وبرنامج التحرير، والمؤلف، وحقوق النشر، والوصف، وصور المعاينة المخفية، وبيانات XMP وIPTC، والتعليقات، وبيانات اعتماد المحتوى (C2PA)، والصور الإضافية المضمّنة |
| **PDF** | PDF | المؤلف، والعنوان، والموضوع، والكلمات المفتاحية، والبرامج المستخدمة، والتواريخ، وبيانات XMP، ومعرّف المستند، وأسماء المعلّقين وتواريخ تعليقاتهم، وبيانات الصور المضمّنة، **والنسخ السابقة المحفوظة داخل الملف** |
| **Office** | DOCX وXLSX وPPTX | المؤلف، وآخر من عدّل الملف، والشركة، والمدير، والقالب، وإجمالي وقت التحرير، والخصائص المخصّصة، والأسماء والتواريخ على التعليقات والتغييرات المتعقَّبة، ومعرّفات الحسابات، ومسارات المجلدات، ومعرّفات جلسات التحرير، وبيانات الصور المضمّنة |
| **الفيديو** | MP4 وMOV وM4V | موقع GPS، والشركة المصنّعة للجهاز وطرازه، وتواريخ التصوير، والبرنامج المستخدم، والوسوم الخاصة بالتطبيقات |

يبقى المحتوى نفسه كما هو تمامًا: الصورة واتجاهها وملف ألوانها، وصفحات PDF، ونصوص المستندات وتعليقاتها (مع استبدال الأسماء بكلمة "المؤلف")، والصوت والصورة في الفيديو.

### علامة "Cleaned by"

تُضاف إلى كل نسخة منظفة علامة **واحدة** فقط تبيّن أنها نُظّفت: في الحقل `Software` للصور، و`Producer` لملفات PDF، و"آخر من عدّل" لملفات Office، ووسم المرمِّز في الفيديو. وتُخبرك الأداة عند إضافتها، ولا تعدّها بيانات متبقية.

يمكنك تغييرها أو إلغاؤها من أعلى الملف `js/app.js` بتعديل `CONFIG.mark`، والقيمة `''` تعني عدم إضافة أي علامة.

### الخصوصية

- تُعالج الملفات في ذاكرة المتصفح ولا تُرفع إلى أي مكان.
- لا تحمّل الصفحة أي شيء من الإنترنت، فالمكتبات والأيقونات والخطوط كلها داخل هذا المجلد، ويمكنك التأكد من ذلك عبر أدوات المطوّر في المتصفح (تبويب Network) أو باستخدامها دون اتصال.
- لا يُحفظ سوى اختيارك للغة والمظهر في `localStorage`.
- يُمحى كل شيء عند إغلاق الصفحة.

### القيود

- **غير مدعوم:** ملفات PDF المحمية بكلمة مرور أو المقيّدة، وصيغ Office القديمة (‎.doc و‎.xls و‎.ppt؛ احفظها أولًا بصيغة ‎.docx أو ‎.xlsx أو ‎.pptx)، وصيغة WebM وغيرها من الصيغ غير المذكورة أعلاه.
- **ملفات PDF الموقّعة رقميًا** يبطل توقيعها، كما يحدث مع أي تعديل على ملف موقّع، لذا نظّف الملف قبل توقيعه.
- **الحجم:** حتى 512 ميغابايت للصور وملفات PDF وOffice، ومقاطع الفيديو بأي طول ما دام فهرسها أقل من 256 ميغابايت.
- **المحتوى المرئي يبقى:** الوجوه ولوحات الشوارع والأسماء المكتوبة داخل المستند جزء من المحتوى، لا من البيانات المخفية.
- **معاينة نسخ PDF** تعتمد على عارض PDF المدمج في المتصفح؛ ويمكن في متصفحات الهاتف التي لا تتضمنه فتح النسخة في تبويب جديد أو تنزيلها.
- **المتصفحات:** الإصدارات الحالية من Chrome وEdge وFirefox وSafari.

### المساهمة

الشيفرة JavaScript عادية دون أي خطوة بناء: عدّل الملف وأعد تحميل الصفحة. لإضافة صيغة جديدة أضف صنفًا في `js/cleaner.js` يتضمن `is` و`inspect` و`clean` ووجّهه في `Cleaner.run()`، وأضف مفاتيح أي بيانات جديدة إلى `labels` في `js/i18n.js` باللغتين. ويسعدنا استقبال البلاغات وطلبات الدمج.

### الترخيص

مفتوح المصدر بترخيص [MIT](LICENSE)، والمكتبات المضمّنة محتفظة بتراخيصها (MIT) في المجلد `vendor/licenses`. وأسماء المنتجات وأيقوناتها المعروضة للدلالة على أنواع الملفات مملوكة لأصحابها.

صنعه [سعيد](https://saeed.my).

</div>
