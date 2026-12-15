import { initializeInstallation } from './lib/storage.js';
import { releasePolicy } from './lib/release-policy.js';

chrome.runtime.onInstalled.addListener(() => {
  if (releasePolicy.rotationScope === 'installation') {
    void initializeInstallation().catch(error => console.error('FreshMind storage initialization failed.', error));
  }
});
