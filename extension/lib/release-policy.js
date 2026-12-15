// SRS 0.1 §9. Keep unresolved product decisions explicit in the preview.
export const releasePolicy = Object.freeze({
  datasetApproved: false,
  rotationScope: null, // 'installation' or 'shared'
  bothMode: null, // 'alternating' or 'parallel'
  searchApproved: false,
  brandingApproved: false,
  licensingApproved: false
});
