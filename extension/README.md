# Page2AI

A Manifest V3 Chrome extension that opens a side panel, captures text from the active tab only when requested, and lets you chat about that page using Chrome's built-in Prompt API.

## Load the extension

1. Open `chrome://extensions` in desktop Chrome.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this folder.
4. Open a regular webpage and click the extension icon to open the side panel.
5. In the side panel, select **Capture page**, review the captured text if desired, then send a question. Leave the message empty to request a summary.

The first model use may require Chrome to download its on-device AI model. Page text is only captured after you click the button and is processed by the local model; this extension does not send it to a server.

## Requirements and limitations

- Chrome 138 or newer on a supported desktop device.
- Chrome's built-in AI must be available for the device. Hardware, free storage, model download, and Chrome rollout requirements apply. If the API or device is unsupported, the panel reports the problem instead of falling back to a cloud service.
- The extension reads up to 12,000 characters from the current page's visible text. Browser-internal pages and other restricted tabs cannot be read.
- Conversation state lasts while the side panel remains open; closing/reopening it starts a new conversation.

See the [Chrome Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api/) for current API availability and device requirements.
