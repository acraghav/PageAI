chrome.action.onClicked.addListener((tab) => {
  if (typeof tab.windowId !== "number" || typeof tab.id !== "number") {
    console.error("Could not open Page2AI: the clicked tab has no tab or window ID.");
    return;
  }

  chrome.storage.session.set({ activeTabId: tab.id }).catch((error) => {
    console.error("Could not save the tab opened with Page2AI.", error);
  });

  chrome.sidePanel.open({ windowId: tab.windowId }).catch((error) => {
    console.error("Could not open the Page2AI side panel.", error);
  });
});
