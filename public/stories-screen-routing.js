(() => {
  const screens = {
    "/marketplace-home/MarketplaceHome.html": "/marketplace-home-mobile/MarketplaceHomeMobile.html",
    "/creator-discovery/CreatorDiscovery.html": "/creator-discovery-mobile/CreatorDiscoveryMobile.html",
    "/work-gallery/WorkGallery.html": "/work-gallery-mobile/WorkGalleryMobile.html",
    "/project-wizard/ProjectWizard.html": "/project-wizard-mobile/ProjectWizardMobile.html",
    "/matching-proposals/MatchingProposals.html": "/matching-proposals-mobile/MatchingProposalsMobile.html",
    "/creator-profile/CreatorProfile.html": "/creator-profile-mobile/CreatorProfileMobile.html",
  };
  const pairs = new Map();
  for (const [desktop, mobile] of Object.entries(screens)) {
    pairs.set(desktop, { desktop, mobile });
    pairs.set(mobile, { desktop, mobile });
  }

  const pair = pairs.get(window.location.pathname);
  if (!pair) return;

  const viewport = window.matchMedia("(max-width: 1023px)");
  const syncScreen = () => {
    const target = viewport.matches ? pair.mobile : pair.desktop;
    if (window.location.pathname === target) return;

    const destination = new URL(target, window.location.origin);
    destination.search = window.location.search;
    destination.hash = window.location.hash;
    window.location.replace(destination);
  };

  syncScreen();
  viewport.addEventListener("change", syncScreen);
})();
