# Page2AI

A Manifest V3 Chrome extension that opens a side panel, captures text from the active tab only when requested, and lets you chat about that page using Chrome's built-in Prompt API.

## Load the extension

1. Open `chrome://extensions` in desktop Chrome.
2. Turn on **Developer mode**.
3. In this folder, run `npm ci` and then `npm run build` (Node.js and npm are required).
4. Choose **Load unpacked** and select this folder.
5. Open a regular webpage and click the extension icon to open the side panel.
6. In the side panel, choose **Main article**, **Selected text**, or **Visible page text**, then select **Capture page**. Review the captured context and ask a question or choose a suggested prompt. Leave the message empty to request a summary.
7. To read a local document, choose a PDF, DOCX, TXT, Markdown, HTML, or HTM file. Text extraction is performed locally. Directly opened PDF URLs are read only after you select **Capture page**; if the host blocks access, download the PDF and select the local file instead.
8. Use **New chat** to clear the conversation while retaining the current capture. **Stop** cancels a response.

The first model use may require Chrome to download its on-device AI model. Captured webpage or document text and your conversation are processed by Chrome's on-device model; Page2AI does not upload them to a cloud AI service. Suggested searches are optional: clicking one opens Google and sends the generated search query to Google. Page2AI does not fetch or display live search results.

## Requirements and limitations

- Chrome 138 or newer on a supported desktop device.
- Chrome's built-in AI must be available for the device. Hardware, free storage, model download, and Chrome rollout requirements apply. If the API or device is unsupported, the panel reports the problem instead of falling back to a cloud service.
- Webpage capture is limited to 12,000 characters; document extraction is limited to 30,000 characters and 20 MB per file. PDFs are limited to 100 pages. Scanned/image-only PDFs need OCR, which is not supported.
- The extension can show available page metadata and outgoing-link counts/domains. It does not access browser history, visit counts, or pages that link to the current page.
- Browser-internal pages and other restricted tabs cannot be read.
- Conversation state lasts while the side panel remains open; closing/reopening it starts a new conversation.

See the [Chrome Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api/) for current API availability and device requirements.
