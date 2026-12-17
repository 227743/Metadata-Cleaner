/*
 * Metadata Cleaner — translations.
 *
 * `page` is the copy of this page, `ui` the tool's interface and `labels` the
 * name and Tabler icon of every finding key the engine reports (js/cleaner.js).
 * Count strings are Intl.PluralRules forms (zero/one/two/few/many/other) with
 * :count; other placeholders are :mark, :n, :size. Keep the keys identical in
 * both languages.
 */
'use strict';

const I18N = {
    "ar": {
        "page": {
            "doc_title": "منظّف البيانات المخفية — أداة مفتوحة المصدر",
            "description": "أداة مفتوحة المصدر تكشف البيانات المخفية في الصور ومستندات PDF وملفات Office ومقاطع الفيديو وتزيلها، وتعمل بالكامل على جهازك دون اتصال.",
            "brand": "منظّف البيانات المخفية",
            "hero_badge": "مفتوح المصدر · يعمل دون اتصال",
            "hero_title_before": "أزِل البيانات المخفية",
            "hero_title_accent": "من ملفاتك",
            "hero_title_after": " قبل مشاركتها.",
            "hero_lead": "تكشف هذه الأداة البيانات المخفية في الصور ومستندات PDF وملفات Office ومقاطع الفيديو، مثل موقع الالتقاط واسم المؤلف وسجل التحرير، ثم تزيلها وتمنحك نسخة نظيفة. تعمل بالكامل على جهازك، دون خادم أو اتصال بالإنترنت.",
            "hero_cta": "ابدأ التنظيف",
            "points": [
                {
                    "icon": "ti-cloud-off",
                    "text": "لا يُرفع أي ملف"
                },
                {
                    "icon": "ti-wifi-off",
                    "text": "تعمل دون اتصال"
                },
                {
                    "icon": "ti-code",
                    "text": "مفتوحة المصدر"
                }
            ],
            "theme": "تبديل المظهر",
            "switch_lang": "English",
            "switch_lang_label": "Switch to English",
            "footer_license": "مفتوح المصدر بترخيص MIT.",
            "footer_made": "صُنع بواسطة"
        },
        "ui": {
            "drop_title": "اسحب ملفاتك وأفلتها هنا",
            "drop_hint": "يمكنك إضافة عدة ملفات دفعة واحدة، وستُفحص بالتتابع.",
            "drop_choose": "اختيار الملفات",
            "drop_active": "أفلت الملفات لبدء الفحص",
            "formats": [
                {
                    "icon": "ti-photo",
                    "name": "الصور",
                    "ext": "JPG · PNG · WebP · HEIC"
                },
                {
                    "icon": "ti-file-type-pdf",
                    "name": "PDF",
                    "ext": ""
                },
                {
                    "icon": "ti-file-text",
                    "name": "Office",
                    "ext": "DOCX · XLSX · PPTX"
                },
                {
                    "icon": "ti-movie",
                    "name": "الفيديو",
                    "ext": "MP4 · MOV"
                }
            ],
            "alert_title": "لا تغادر ملفاتك جهازك",
            "alert_body": "تجري القراءة والتنظيف والتحقق بالكامل داخل هذا المتصفح، فلا يُرفع أي ملف ولا يُحفظ، ويُمحى كل شيء عند إغلاق الصفحة.",
            "steps": [
                {
                    "title": "أضف ملفاتك",
                    "body": "اسحبها إلى المنطقة أعلاه أو اخترها من جهازك."
                },
                {
                    "title": "اطّلع على البيانات المخفية",
                    "body": "تُعرض كل معلومة مخفية بقيمتها الفعلية."
                },
                {
                    "title": "نزّل النسخة المنظفة",
                    "body": "الصورة أو الصفحة أو الفيديو نفسه، دون البيانات المخفية."
                }
            ],
            "files": {
                "zero": "لا توجد ملفات",
                "one": "ملف واحد",
                "two": "ملفان",
                "few": ":count ملفات",
                "many": ":count ملفًا",
                "other": ":count ملف"
            },
            "download": "تنزيل النسخة المنظفة",
            "download_all": "تنزيل الكل",
            "clear": "مسح القائمة",
            "remove": "إزالة من القائمة",
            "stages": [
                "قراءة الملف",
                "البحث عن البيانات المخفية",
                "إزالة البيانات المخفية",
                "التحقق من النسخة المنظفة"
            ],
            "badge": {
                "one": "أُزيلت معلومة واحدة",
                "two": "أُزيلت معلومتان",
                "few": "أُزيلت :count معلومات",
                "many": "أُزيلت :count معلومةً",
                "other": "أُزيلت :count معلومة"
            },
            "badge_left": {
                "one": "تبقّت معلومة واحدة",
                "two": "تبقّت معلومتان",
                "few": "تبقّت :count معلومات",
                "many": "تبقّت :count معلومةً",
                "other": "تبقّت :count معلومة"
            },
            "badge_none": "نظيف أصلًا",
            "badge_error": "تعذّرت المعالجة",
            "found": {
                "one": "عُثر على معلومة مخفية واحدة وأُزيلت.",
                "two": "عُثر على معلومتين مخفيتين وأُزيلتا.",
                "few": "عُثر على :count معلومات مخفية وأُزيلت.",
                "many": "عُثر على :count معلومةً مخفيةً وأُزيلت.",
                "other": "عُثر على :count معلومة مخفية وأُزيلت."
            },
            "verified": "وقد جرى التحقق من النسخة المنظفة، ولم يتبقَّ فيها شيء.",
            "left": {
                "one": "تعذّرت إزالة معلومة واحدة، وهي معروضة أدناه.",
                "two": "تعذّرت إزالة معلومتين، وهما معروضتان أدناه.",
                "few": "تعذّرت إزالة :count معلومات، وهي معروضة أدناه.",
                "many": "تعذّرت إزالة :count معلومةً، وهي معروضة أدناه.",
                "other": "تعذّرت إزالة :count معلومة، وهي معروضة أدناه."
            },
            "none": "لم يُعثر على أي بيانات مخفية، فالملف نظيف أصلًا.",
            "mark_note": "أُضيفت إلى النسخة المنظفة علامة واحدة فقط تُبيّن أنها نُظّفت: :mark.",
            "found_title": "البيانات التي عُثر عليها وأُزيلت",
            "left_title": "بيانات باقية في النسخة المنظفة",
            "show_all": "عرض الكل (:count)",
            "show_less": "عرض أقل",
            "more_rows": "+ :count أخرى",
            "working": "جارٍ فحص الملفات…",
            "total": {
                "one": "أُزيلت معلومة مخفية واحدة.",
                "two": "أُزيلت معلومتان مخفيتان.",
                "few": "أُزيلت :count معلومات مخفية.",
                "many": "أُزيلت :count معلومةً مخفيةً.",
                "other": "أُزيلت :count معلومة مخفية."
            },
            "total_none": "لم يُعثر على أي بيانات مخفية.",
            "media_title": "عرض ما كان مخفيًا",
            "view": "عرض",
            "view_version": "عرض النسخة :n",
            "version": "النسخة :n",
            "close": "إغلاق",
            "preview_seen": "ما يراه الجميع",
            "preview_hidden": "المخفي داخل الملف",
            "preview_note": "كان هذا موجودًا داخل ملفك الأصلي، ولا تحتويه النسخة المنظفة.",
            "preview_open": "فتح في تبويب جديد",
            "preview_download": "تنزيل هذه النسخة",
            "preview_fallback": "إن لم تظهر المعاينة على جهازك، افتحها في تبويب جديد.",
            "version_details": "البيانات المحفوظة في هذه النسخة",
            "anon_author": "المؤلف",
            "kinds": {
                "image": "صورة",
                "pdf": "PDF",
                "word": "Word",
                "excel": "Excel",
                "powerpoint": "PowerPoint",
                "video": "فيديو"
            },
            "errors": {
                "unsupported": "هذا النوع من الملفات غير مدعوم حاليًا. الأنواع المدعومة: الصور، وPDF، وWord، وExcel، وPowerPoint، وفيديو MP4 وMOV.",
                "old_office": "هذا الملف بصيغة Office القديمة (‎.doc أو ‎.xls أو ‎.ppt). افتحه في Office واحفظه بصيغة ‎.docx أو ‎.xlsx أو ‎.pptx، ثم نظّف النسخة الجديدة.",
                "locked": "ملف PDF هذا محمي بكلمة مرور أو مقيّد، ولا يمكن تعديله هنا. أزِل الحماية أولًا، ثم أعد المحاولة.",
                "broken": "تعذّرت قراءة هذا الملف، فقد يكون تالفًا أو بصيغة تختلف عن امتداده.",
                "too_big": "حجم الملف أكبر من أن يُنظَّف داخل المتصفح (أكثر من :size)."
            }
        },
        "labels": {
            "location": {
                "label": "الموقع",
                "icon": "ti-map-pin"
            },
            "camera": {
                "label": "الكاميرا أو الهاتف",
                "icon": "ti-device-mobile"
            },
            "lens": {
                "label": "العدسة",
                "icon": "ti-aperture"
            },
            "serial": {
                "label": "الرقم التسلسلي للجهاز",
                "icon": "ti-barcode"
            },
            "owner": {
                "label": "مالك الجهاز",
                "icon": "ti-user"
            },
            "software": {
                "label": "البرنامج",
                "icon": "ti-apps"
            },
            "taken": {
                "label": "تاريخ الالتقاط",
                "icon": "ti-calendar"
            },
            "created": {
                "label": "تاريخ الإنشاء",
                "icon": "ti-calendar-plus"
            },
            "modified": {
                "label": "تاريخ آخر تعديل",
                "icon": "ti-calendar-time"
            },
            "printed": {
                "label": "تاريخ آخر طباعة",
                "icon": "ti-printer"
            },
            "author": {
                "label": "المؤلف",
                "icon": "ti-user"
            },
            "last_editor": {
                "label": "آخر من عدّل الملف",
                "icon": "ti-user-edit"
            },
            "people": {
                "label": "أسماء المعلّقين والمحرّرين",
                "icon": "ti-users"
            },
            "accounts": {
                "label": "معرّفات الحسابات أو عناوين البريد الإلكتروني",
                "icon": "ti-at"
            },
            "copyright": {
                "label": "حقوق النشر",
                "icon": "ti-copyright"
            },
            "title": {
                "label": "العنوان",
                "icon": "ti-heading"
            },
            "subject": {
                "label": "الموضوع",
                "icon": "ti-file-description"
            },
            "keywords": {
                "label": "الكلمات المفتاحية",
                "icon": "ti-tags"
            },
            "description": {
                "label": "الوصف",
                "icon": "ti-align-left"
            },
            "comment": {
                "label": "تعليق",
                "icon": "ti-message"
            },
            "category": {
                "label": "التصنيف",
                "icon": "ti-category"
            },
            "revisions": {
                "label": "عدد مرات الحفظ",
                "icon": "ti-history"
            },
            "status": {
                "label": "الحالة",
                "icon": "ti-flag"
            },
            "company": {
                "label": "الشركة",
                "icon": "ti-building"
            },
            "manager": {
                "label": "المدير",
                "icon": "ti-user-star"
            },
            "app": {
                "label": "أُنشئ باستخدام",
                "icon": "ti-apps"
            },
            "producer": {
                "label": "حُوِّل باستخدام",
                "icon": "ti-file-export"
            },
            "template": {
                "label": "القالب",
                "icon": "ti-template"
            },
            "edit_time": {
                "label": "إجمالي وقت التحرير (بالدقائق)",
                "icon": "ti-clock"
            },
            "custom": {
                "label": "خصائص مخصّصة",
                "icon": "ti-list-details"
            },
            "path": {
                "label": "مسار مجلد على الجهاز",
                "icon": "ti-folder"
            },
            "rsid": {
                "label": "معرّفات جلسات التحرير",
                "icon": "ti-fingerprint"
            },
            "edit_dates": {
                "label": "تواريخ التعليقات والتغييرات المتعقَّبة",
                "icon": "ti-calendar-event"
            },
            "thumbnail": {
                "label": "صورة معاينة مخفية",
                "icon": "ti-photo"
            },
            "makernote": {
                "label": "بيانات خاصة بالشركة المصنّعة للكاميرا",
                "icon": "ti-lock-square"
            },
            "xmp": {
                "label": "بيانات XMP (سجل التحرير والبرنامج والمؤلف)",
                "icon": "ti-code"
            },
            "iptc": {
                "label": "بيانات IPTC (الوصف والحقوق والكلمات المفتاحية)",
                "icon": "ti-news"
            },
            "c2pa": {
                "label": "بيانات اعتماد المحتوى (C2PA)",
                "icon": "ti-certificate"
            },
            "extra_images": {
                "label": "صور إضافية داخل الملف (خرائط العمق أو HDR)",
                "icon": "ti-stack-2"
            },
            "app_data": {
                "label": "بيانات أضافتها التطبيقات",
                "icon": "ti-puzzle"
            },
            "text": {
                "label": "ملاحظات نصية",
                "icon": "ti-note"
            },
            "old_versions": {
                "label": "نسخ سابقة محفوظة داخل الملف",
                "icon": "ti-versions"
            },
            "doc_id": {
                "label": "المعرّف الفريد للملف",
                "icon": "ti-fingerprint"
            },
            "images_meta": {
                "label": "صور داخلية تحمل بياناتها الخاصة",
                "icon": "ti-photo-search"
            },
            "tag": {
                "label": "معلومة أخرى",
                "icon": "ti-tag"
            }
        }
    },
    "en": {
        "page": {
            "doc_title": "Metadata Cleaner — open-source tool",
            "description": "An open-source tool that reveals and removes the hidden data in photos, PDFs, Office files and videos, entirely on your device and offline.",
            "brand": "Metadata Cleaner",
            "hero_badge": "Open source · works offline",
            "hero_title_before": "Remove the hidden data",
            "hero_title_accent": "from your files",
            "hero_title_after": " before you share them.",
            "hero_lead": "This tool reveals the hidden data in photos, PDFs, Office files and videos, such as capture location, author name and editing history, then removes it and gives you a clean copy. It runs entirely on your device, with no server and no internet connection.",
            "hero_cta": "Start cleaning",
            "points": [
                {
                    "icon": "ti-cloud-off",
                    "text": "Nothing is uploaded"
                },
                {
                    "icon": "ti-wifi-off",
                    "text": "Works offline"
                },
                {
                    "icon": "ti-code",
                    "text": "Open source"
                }
            ],
            "theme": "Toggle theme",
            "switch_lang": "العربية",
            "switch_lang_label": "التبديل إلى العربية",
            "footer_license": "Open source under the MIT licence.",
            "footer_made": "Made by"
        },
        "ui": {
            "drop_title": "Drag and drop your files here",
            "drop_hint": "You can add several files at once; they are checked one after another.",
            "drop_choose": "Choose files",
            "drop_active": "Release to start scanning",
            "formats": [
                {
                    "icon": "ti-photo",
                    "name": "Photos",
                    "ext": "JPG · PNG · WebP · HEIC"
                },
                {
                    "icon": "ti-file-type-pdf",
                    "name": "PDF",
                    "ext": ""
                },
                {
                    "icon": "ti-file-text",
                    "name": "Office",
                    "ext": "DOCX · XLSX · PPTX"
                },
                {
                    "icon": "ti-movie",
                    "name": "Videos",
                    "ext": "MP4 · MOV"
                }
            ],
            "alert_title": "Your files never leave your device",
            "alert_body": "Reading, cleaning and checking all happen inside this browser. Nothing is uploaded or saved, and closing the page clears everything.",
            "steps": [
                {
                    "title": "Add your files",
                    "body": "Drop them above or choose them from your device."
                },
                {
                    "title": "Review the hidden details",
                    "body": "Every hidden detail is listed with its actual value."
                },
                {
                    "title": "Download the clean copy",
                    "body": "Same picture, page or video, without the hidden details."
                }
            ],
            "files": {
                "one": ":count file",
                "other": ":count files"
            },
            "download": "Download clean copy",
            "download_all": "Download all",
            "clear": "Clear list",
            "remove": "Remove from list",
            "stages": [
                "Reading the file",
                "Looking for hidden details",
                "Removing them",
                "Checking the clean copy"
            ],
            "badge": {
                "one": ":count removed",
                "other": ":count removed"
            },
            "badge_left": {
                "one": ":count left",
                "other": ":count left"
            },
            "badge_none": "Already clean",
            "badge_error": "Not processed",
            "found": {
                "one": "Found and removed :count hidden detail.",
                "other": "Found and removed :count hidden details."
            },
            "verified": "The clean copy was checked again and nothing remains.",
            "left": {
                "one": ":count detail could not be removed and is listed below.",
                "other": ":count details could not be removed and are listed below."
            },
            "none": "No hidden details were found. This file is already clean.",
            "mark_note": "One tag was added to the clean copy so you can tell it was cleaned: :mark.",
            "found_title": "What we found and removed",
            "left_title": "Still in the clean copy",
            "show_all": "Show all :count",
            "show_less": "Show less",
            "more_rows": "+ :count more",
            "working": "Checking your files…",
            "total": {
                "one": "Removed :count hidden detail in total.",
                "other": "Removed :count hidden details in total."
            },
            "total_none": "Nothing hidden was found.",
            "media_title": "See what was hidden",
            "view": "View",
            "view_version": "View version :n",
            "version": "Version :n",
            "close": "Close",
            "preview_seen": "What everyone sees",
            "preview_hidden": "Hidden inside the file",
            "preview_note": "This was inside your original file. The clean copy doesn't contain it.",
            "preview_open": "Open in a new tab",
            "preview_download": "Download this version",
            "preview_fallback": "If the preview doesn't appear on your device, open it in a new tab.",
            "version_details": "Details saved in this version",
            "anon_author": "Author",
            "kinds": {
                "image": "Photo",
                "pdf": "PDF",
                "word": "Word",
                "excel": "Excel",
                "powerpoint": "PowerPoint",
                "video": "Video"
            },
            "errors": {
                "unsupported": "This kind of file isn't supported yet. Try a photo, PDF, Word, Excel, PowerPoint or MP4/MOV video.",
                "old_office": "This is the old Office format (.doc, .xls, .ppt). Open it in Office, save it as .docx, .xlsx or .pptx, then clean that copy.",
                "locked": "This PDF is password-protected or restricted, so it can't be changed here. Remove the protection first, then try again.",
                "broken": "Couldn't read this file. It may be damaged or not what its name says.",
                "too_big": "This file is too big to clean in the browser (over :size)."
            }
        },
        "labels": {
            "location": {
                "label": "Location",
                "icon": "ti-map-pin"
            },
            "camera": {
                "label": "Camera or phone",
                "icon": "ti-device-mobile"
            },
            "lens": {
                "label": "Lens",
                "icon": "ti-aperture"
            },
            "serial": {
                "label": "Device serial number",
                "icon": "ti-barcode"
            },
            "owner": {
                "label": "Device owner",
                "icon": "ti-user"
            },
            "software": {
                "label": "Software",
                "icon": "ti-apps"
            },
            "taken": {
                "label": "Taken on",
                "icon": "ti-calendar"
            },
            "created": {
                "label": "Created on",
                "icon": "ti-calendar-plus"
            },
            "modified": {
                "label": "Last modified",
                "icon": "ti-calendar-time"
            },
            "printed": {
                "label": "Last printed",
                "icon": "ti-printer"
            },
            "author": {
                "label": "Author",
                "icon": "ti-user"
            },
            "last_editor": {
                "label": "Last edited by",
                "icon": "ti-user-edit"
            },
            "people": {
                "label": "Names of commenters and editors",
                "icon": "ti-users"
            },
            "accounts": {
                "label": "Account IDs or emails",
                "icon": "ti-at"
            },
            "copyright": {
                "label": "Copyright",
                "icon": "ti-copyright"
            },
            "title": {
                "label": "Title",
                "icon": "ti-heading"
            },
            "subject": {
                "label": "Subject",
                "icon": "ti-file-description"
            },
            "keywords": {
                "label": "Keywords",
                "icon": "ti-tags"
            },
            "description": {
                "label": "Description",
                "icon": "ti-align-left"
            },
            "comment": {
                "label": "Comment",
                "icon": "ti-message"
            },
            "category": {
                "label": "Category",
                "icon": "ti-category"
            },
            "revisions": {
                "label": "Times saved",
                "icon": "ti-history"
            },
            "status": {
                "label": "Status",
                "icon": "ti-flag"
            },
            "company": {
                "label": "Company",
                "icon": "ti-building"
            },
            "manager": {
                "label": "Manager",
                "icon": "ti-user-star"
            },
            "app": {
                "label": "Made with",
                "icon": "ti-apps"
            },
            "producer": {
                "label": "Converted with",
                "icon": "ti-file-export"
            },
            "template": {
                "label": "Template",
                "icon": "ti-template"
            },
            "edit_time": {
                "label": "Total editing time (minutes)",
                "icon": "ti-clock"
            },
            "custom": {
                "label": "Custom property",
                "icon": "ti-list-details"
            },
            "path": {
                "label": "Folder path on a computer",
                "icon": "ti-folder"
            },
            "rsid": {
                "label": "Editing session IDs",
                "icon": "ti-fingerprint"
            },
            "edit_dates": {
                "label": "Dates on comments and tracked changes",
                "icon": "ti-calendar-event"
            },
            "thumbnail": {
                "label": "Hidden preview image",
                "icon": "ti-photo"
            },
            "makernote": {
                "label": "Camera maker's private data",
                "icon": "ti-lock-square"
            },
            "xmp": {
                "label": "XMP block (editing history, app and author details)",
                "icon": "ti-code"
            },
            "iptc": {
                "label": "IPTC block (captions, credits, keywords)",
                "icon": "ti-news"
            },
            "c2pa": {
                "label": "Content credentials (who made or edited it)",
                "icon": "ti-certificate"
            },
            "extra_images": {
                "label": "Extra images inside the file (depth or HDR maps)",
                "icon": "ti-stack-2"
            },
            "app_data": {
                "label": "Data left by editing apps",
                "icon": "ti-puzzle"
            },
            "text": {
                "label": "Text note",
                "icon": "ti-note"
            },
            "old_versions": {
                "label": "Earlier saved versions inside the file",
                "icon": "ti-versions"
            },
            "doc_id": {
                "label": "Unique file ID",
                "icon": "ti-fingerprint"
            },
            "images_meta": {
                "label": "Pictures inside that carry their own details",
                "icon": "ti-photo-search"
            },
            "tag": {
                "label": "Other detail",
                "icon": "ti-tag"
            }
        }
    }
};
