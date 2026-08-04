chrome.webRequest.onBeforeRequest.addListener(
    (details) => {
        let submissionId = parseSubmissionId(details.url);
        if (submissionId) {
            sendMessage(submissionId);
        }
    },
    { urls: ["https://leetcode.com/*"] }
);

function parseSubmissionId(url) {
    if (!url) {
        return;
    }

    const regex = /\/submissions\/(?:detail\/)?(\d+)/;
    const match = url.match(regex);

    if (!match) {
        return;
    }
    const submissionId = parseInt(match[1], 10);
    return submissionId;
}

function sendMessage(submissionId) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
            chrome.tabs.sendMessage(tabs[0].id, {
                submissionId: submissionId,
            });
        }
    });
}
