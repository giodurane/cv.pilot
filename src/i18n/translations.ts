import type { AtsCheckCategory, Language } from '../types/pilot';

export interface AppStrings {
  brandSub: string;
  topbar: {
    template: string;
    sample: string;
    loadSamplePlaceholder: string;
    chooseProfile: string;
    pageFormatAria: string;
    formatA4Title: string;
    formatLetterTitle: string;
    languageAria: string;
    atsTooltip: string;
    import: string;
    importTitle: string;
    downloadHtmlTitle: string;
    options: string;
    exportPdfDesktop: string;
    exportPdfMobile: string;
    exportPdfTitle: string;
    mobileTemplateLabel: string;
    mobilePresetLabel: string;
    mobileLanguageLabel: string;
    docModeAria: string;
    docModeCv: string;
    docModeCoverLetter: string;
    profilesBtn: string;
    profilesTitle: string;
  };
  tabs: {
    preview: string;
    previewFull: string;
    form: string;
    formFull: string;
    coverLetterFormFull: string;
    html: string;
    htmlFull: string;
    ats: string;
    atsFull: string;
    plaintext: string;
    plaintextFull: string;
    synced: string;
    customHtml: string;
    leftPaneAria: string;
    rightPaneAria: string;
  };
  form: {
    customHtmlNotice: string;
    syncHtmlBtn: string;
    sections: {
      personal: string;
      licenses: string;
      hours: string;
      experience: string;
      education: string;
      extras: string;
      layout: string;
    };
    personalTitle: string;
    personalDesc: string;
    fullName: string;
    rankTitle: string;
    location: string;
    phone: string;
    email: string;
    linkedin: string;
    nationality: string;
    availability: string;
    rightToWork: string;
    photoTitle: string;
    photoHint: string;
    photoUpload: string;
    photoChange: string;
    photoRemove: string;
    photoShowInCv: string;
    photoInvalidFormat: string;
    photoTooLarge: string;
    photoProcessError: string;
    photoCropTitle: string;
    photoCropHint: string;
    photoZoom: string;
    photoReset: string;
    photoApply: string;
    photoCancel: string;
    summary: string;
    summaryPlaceholder: string;
    licensesTitle: string;
    licensesDesc: string;
    authority: string;
    licenseType: string;
    licenseNumber: string;
    medicalExpiry: string;
    medicalRestrictions: string;
    medicalRestrictionsPlaceholder: string;
    medicalRestrictionChipsLabel: string;
    icaoLanguagesHeading: string;
    icaoLanguagesHint: string;
    addIcaoLanguage: string;
    icaoLanguageItem: string;
    deleteIcaoLanguage: string;
    icaoLanguageName: string;
    icaoLevelLabel: string;
    icaoLevel4: string;
    icaoLevel5: string;
    icaoLevel6: string;
    icaoExpiryLabel: string;
    icaoPermanentHint: string;
    endorsements: string;
    typeRatingsHeading: string;
    addRating: string;
    ratingItem: string;
    deleteRating: string;
    aircraftClass: string;
    privileges: string;
    validity: string;
    statusDetail: string;
    hoursTitle: string;
    hoursDesc: string;
    importCsvBtn: string;
    importCsvHint: string;
    simulator: string;
    breakdownHeading: string;
    addFleet: string;
    aircraftItem: string;
    deleteAircraft: string;
    aircraftModel: string;
    hoursLabel: string;
    roleLabel: string;
    experienceTitle: string;
    experienceDesc: string;
    addRole: string;
    addNonAviationRole: string;
    aviationRoleTag: string;
    nonAviationRoleTag: string;
    roleCategoryAria: string;
    experienceItem: string;
    deleteExperience: string;
    roleRank: string;
    jobTitle: string;
    operator: string;
    companyOrg: string;
    fleetAircraft: string;
    baseLocation: string;
    startDate: string;
    endDate: string;
    highlightsLabel: string;
    addBullet: string;
    bulletPlaceholder: string;
    nonAviationBulletPlaceholder: string;
    deleteBullet: string;
    educationTitle: string;
    educationDesc: string;
    addEducation: string;
    educationItem: string;
    deleteEducation: string;
    programDegree: string;
    atoUniversity: string;
    locationShort: string;
    trainingStart: string;
    trainingStartMonth: string;
    trainingStartYear: string;
    trainingEnd: string;
    trainingEndMonth: string;
    trainingEndYear: string;
    trainingCurrent: string;
    eduDetailsLabel: string;
    eduDetailsPlaceholder: string;
    extrasTitle: string;
    extrasDesc: string;
    certsHeading: string;
    addCert: string;
    certItem: string;
    deleteCert: string;
    certName: string;
    certDetail: string;
    layoutTitle: string;
    layoutDesc: string;
    densityHeading: string;
    densityCompact: string;
    densityStandard: string;
    densitySpacious: string;
    sectionOrderHeading: string;
    resetOrderBtn: string;
    moveUp: string;
    moveDown: string;
    visibleLabel: string;
    hiddenLabel: string;
    cvSections: {
      summary: string;
      licenses: string;
      hours: string;
      experience: string;
      otherExperience: string;
      education: string;
      certifications: string;
    };
  };
  htmlEditor: {
    blocksLabel: string;
    regenerateFromForm: string;
    regenerateTitle: string;
    copied: string;
    copyHtml: string;
    statusLeft: string;
    lines: string;
    chars: string;
  };
  preview: {
    onePage: string;
    pages: (n: number) => string;
    fitOnePageBtn: string;
    fitOnePageTitle: string;
    densityCompactShort: string;
    densityStandardShort: string;
    densitySpaciousShort: string;
    zoomOut: string;
    zoomIn: string;
    fit: string;
    fitTitle: string;
    iframeTitle: string;
    pageBreak: (from: number, to: number) => string;
  };
  ats: {
    categories: Record<AtsCheckCategory, string>;
    plaintextTitle: string;
    plaintextDesc: string;
    plaintextDescCoverLetter: string;
    words: string;
    chars: string;
    copied: string;
    copyText: string;
    emptyPlaintext: string;
    heroDesc: string;
    heroDescCoverLetter: string;
    errors: string;
    warnings: string;
    passed: string;
    recommendation: string;
    keywordsTitle: (found: number, total: number) => string;
    missingPrefix: string;
  };
  profiles: {
    title: string;
    subtitle: string;
    close: string;
    activeBadge: string;
    newProfilePlaceholder: string;
    createBtn: string;
    seedLabel: string;
    seedCurrent: string;
    seedBlank: string;
    switchBtn: string;
    duplicateBtn: string;
    renameBtn: string;
    saveRenameBtn: string;
    cancelRenameBtn: string;
    deleteBtn: string;
    deleteDisabledTitle: string;
    exportProfileBtn: string;
    copySuffix: string;
    updatedAtLabel: string;
    backupTitle: string;
    backupDesc: string;
    exportWorkspaceBtn: string;
    importModeLabel: string;
    importMerge: string;
    importReplace: string;
    importWorkspaceBtn: string;
    defaultNewProfileName: string;
  };
  coverLetter: {
    title: string;
    desc: string;
    generateFromProfileBtn: string;
    generateFromProfileTitle: string;
    recipientName: string;
    companyName: string;
    roleTitle: string;
    location: string;
    date: string;
    subject: string;
    salutation: string;
    opening: string;
    openingPlaceholder: string;
    body: string;
    bodyPlaceholder: string;
    closing: string;
    signature: string;
    targetKeywords: string;
    targetKeywordsHint: string;
  };
  printModal: {
    title: string;
    close: string;
    introBefore: string;
    introStrong: string;
    introAfter: string;
    step1Before: string;
    step1Strong1: string;
    step1Mid: string;
    step1Strong2: string;
    step1After: string;
    step2Before: string;
    step2Mid: string;
    step2Strong2: string;
    step3Before: string;
    step3Strong1: string;
    step3Mid1: string;
    step3Strong2: string;
    step3Mid2: string;
    step3Strong3: string;
    step3After: string;
    dontShowAgain: string;
    cancel: string;
    confirm: string;
  };
  toasts: {
    syncedFromForm: string;
    templateApplied: (name: string) => string;
    presetLoaded: (label: string) => string;
    htmlDownloaded: string;
    htmlImported: (filename: string) => string;
    languageChanged: string;
    csvImported: (rows: number, totalHours: string) => string;
    csvEmpty: string;
    csvFileTooLarge: string;
    csvTooManyRows: string;
    csvInvalidFileType: string;
    profileSwitched: (name: string) => string;
    profileCreated: (name: string) => string;
    profileDuplicated: (name: string) => string;
    profileRenamed: (name: string) => string;
    profileDeleted: (name: string) => string;
    cannotDeleteLastProfile: string;
    coverLetterGenerated: string;
    jsonExported: string;
    jsonImported: (count: number, mode: 'merge' | 'replace') => string;
    jsonImportInvalidJson: string;
    jsonImportInvalidSchema: string;
    jsonImportEmptyProfiles: string;
  };
  footer: {
    developedBy: string;
    licenseLabel: string;
  };
  exportNames: {
    coverLetterPdfWithName: (name: string) => string;
    coverLetterPdfDefault: string;
    cvPdfWithName: (name: string) => string;
    cvPdfDefault: string;
    coverLetterHtmlSlug: string;
    coverLetterHtmlDefault: string;
    cvHtmlDefault: string;
  };
}

const en: AppStrings = {
    brandSub: 'Aviation ATS CV Studio',
    topbar: {
      template: 'Template',
      sample: 'Sample',
      loadSamplePlaceholder: 'Load pilot profile...',
      chooseProfile: 'Choose profile...',
      pageFormatAria: 'Page format',
      formatA4Title: 'A4 (210 × 297 mm — EASA / International)',
      formatLetterTitle: 'US Letter (8.5 × 11 in — FAA / North America)',
      languageAria: 'Application and template language',
      atsTooltip: 'Open full ATS compatibility report',
      import: 'Import',
      importTitle: 'Import your own .html file to audit ATS score and export PDF',
      downloadHtmlTitle: 'Download clean HTML file',
      options: 'Options',
      exportPdfDesktop: 'Export PDF (ATS)',
      exportPdfMobile: 'PDF',
      exportPdfTitle: 'Export 100% selectable vector ATS-safe PDF',
      mobileTemplateLabel: 'ATS Template',
      mobilePresetLabel: 'Load sample profile',
      mobileLanguageLabel: 'Language',
      docModeAria: 'Document mode',
      docModeCv: 'CV',
      docModeCoverLetter: 'Cover Letter',
      profilesBtn: 'Profiles',
      profilesTitle: 'Manage saved CV profiles & versions',
    },
    tabs: {
      preview: 'Preview',
      previewFull: 'PDF Preview',
      form: 'Form',
      formFull: 'Pilot Form',
      coverLetterFormFull: 'Cover Letter',
      html: 'HTML',
      htmlFull: 'HTML Editor',
      ats: 'ATS',
      atsFull: 'ATS Validator',
      plaintext: 'ATS Text',
      plaintextFull: 'ATS Plain Text',
      synced: 'Synced',
      customHtml: 'Custom HTML',
      leftPaneAria: 'Editor panel',
      rightPaneAria: 'Preview and ATS panel',
    },
    form: {
      customHtmlNotice:
        'HTML was edited manually. You can regenerate clean synced HTML from the form whenever you want.',
      syncHtmlBtn: 'Sync HTML',
      sections: {
        personal: 'Contact',
        licenses: 'Licenses',
        hours: 'Flight Hours',
        experience: 'Experience',
        education: 'Training',
        extras: 'Certifications',
        layout: 'Layout & Order',
      },
      personalTitle: 'Personal Details & Pilot Profile',
      personalDesc:
        'Clean plain-text header details (no icons or graphics) for maximum ATS parseability.',
      fullName: 'Full Name',
      rankTitle: 'Headline / Rank / Fleet',
      location: 'Location / Home Base (ICAO)',
      phone: 'Phone (with country code)',
      email: 'Email address',
      linkedin: 'LinkedIn / Website (optional)',
      nationality: 'Nationality / Passport',
      availability: 'Availability / Notice Period',
      rightToWork: 'Right to Work',
      photoTitle: 'Candidate Photo (optional)',
      photoHint:
        'Recommended for European/Middle East carriers that request a headshot. Toggle off for strict US/UK ATS portals.',
      photoUpload: 'Upload photo',
      photoChange: 'Change photo',
      photoRemove: 'Remove',
      photoShowInCv: 'Show photo in CV',
      photoInvalidFormat: 'Unsupported format. Please select a JPG, PNG, or WebP image.',
      photoTooLarge: 'Image is too large (max 10 MB).',
      photoProcessError: 'Could not process the selected image.',
      photoCropTitle: 'Adjust Candidate Photo',
      photoCropHint: 'Drag the image to center your face and use the slider to zoom.',
      photoZoom: 'Zoom',
      photoReset: 'Center',
      photoApply: 'Save photo',
      photoCancel: 'Cancel',
      summary: 'Professional Summary',
      summaryPlaceholder:
        'Concise summary of total flight hours, fleet experience, regulatory framework (EASA Part-FCL / Part-CAT) and safety record...',
      licensesTitle: 'EASA Licenses, ICAO Languages & Medical Certificate',
      licensesDesc:
        'European airline ATS filters look first for your EASA license (ATPL/CPL/fATPL), member authority, Class 1 Medical and ICAO language level.',
      authority: 'Aviation Authority (EASA)',
      licenseType: 'License / Certificate Type',
      licenseNumber: 'License Number (optional)',
      medicalExpiry: 'Class 1 Medical Expiry',
      medicalRestrictions: 'Medical Restrictions',
      medicalRestrictionsPlaceholder: 'None (or e.g. VDL, VML, TML)',
      medicalRestrictionChipsLabel: 'Common EASA MED codes (click to toggle)',
      icaoLanguagesHeading: 'ICAO Language Proficiency (max 3 languages)',
      icaoLanguagesHint: 'Add up to 3 languages with ICAO level (4–6) and optional expiration date.',
      addIcaoLanguage: 'Add language',
      icaoLanguageItem: 'ICAO Language',
      deleteIcaoLanguage: 'Remove language',
      icaoLanguageName: 'Language',
      icaoLevelLabel: 'ICAO Level',
      icaoLevel4: 'Level 4 (Operational)',
      icaoLevel5: 'Level 5 (Extended)',
      icaoLevel6: 'Level 6 (Expert)',
      icaoExpiryLabel: 'Expiry (optional)',
      icaoPermanentHint: 'Permanent',
      endorsements: 'Endorsements & Privileges',
      typeRatingsHeading: 'Type Ratings / Class Ratings',
      addRating: 'Add Rating',
      ratingItem: 'Rating',
      deleteRating: 'Remove rating',
      aircraftClass: 'Aircraft / Class',
      privileges: 'Privileges',
      validity: 'Valid Until (LPC/OPC)',
      statusDetail: 'Status detail',
      hoursTitle: 'Flight Time Summary',
      hoursDesc:
        'Leave empty or 0 for fields that do not apply; the template automatically hides unused columns in the ATS table.',
      importCsvBtn: 'Import Logbook CSV',
      importCsvHint:
        'Works with CSV/TSV/TXT exports from ForeFlight, LogTen Pro, Garmin Pilot, SkyDemon, and PilotLog (max 5 MB / 25,000 rows).',
      simulator: 'Simulator (FFS/FNPT)',
      breakdownHeading: 'Flight Hours by Aircraft Type',
      addFleet: 'Add Aircraft',
      aircraftItem: 'Aircraft',
      deleteAircraft: 'Remove aircraft',
      aircraftModel: 'Aircraft model',
      hoursLabel: 'Hours',
      roleLabel: 'Role (PIC / SFO / FO / FI)',
      experienceTitle: 'Flight & Professional Experience',
      experienceDesc:
        'Add both aviation positions and non-aviation roles (rendered in separate sections for clear airline ATS scanning).',
      addRole: 'Flight Role',
      addNonAviationRole: 'Non-Aviation',
      aviationRoleTag: 'Aviation',
      nonAviationRoleTag: 'Non-Aviation',
      roleCategoryAria: 'Experience category',
      experienceItem: 'Experience',
      deleteExperience: 'Remove experience',
      roleRank: 'Position / Rank',
      jobTitle: 'Job Title / Role',
      operator: 'Airline / Operator',
      companyOrg: 'Company / Organization',
      fleetAircraft: 'Fleet / Aircraft',
      baseLocation: 'Base / Location',
      startDate: 'Start',
      endDate: 'End',
      highlightsLabel: 'Achievements & responsibilities (ATS bullets)',
      addBullet: 'Add bullet',
      bulletPlaceholder:
        'Describe operational responsibilities, procedures, or measurable achievements...',
      nonAviationBulletPlaceholder:
        'Highlight transferable skills: leadership, teamwork, high-pressure operations, or customer service...',
      deleteBullet: 'Remove bullet',
      educationTitle: 'Flight Training (ATO) & Education',
      educationDesc:
        'Include your ATO school, ATPL theory average, APS MCC / JOC, and university degree.',
      addEducation: 'Add Training',
      educationItem: 'Training',
      deleteEducation: 'Remove training',
      programDegree: 'Program / Degree',
      atoUniversity: 'ATO / University',
      locationShort: 'Location',
      trainingStart: 'Start (Month / Year)',
      trainingStartMonth: 'Start month',
      trainingStartYear: 'Start year',
      trainingEnd: 'End (Month / Year)',
      trainingEndMonth: 'End month',
      trainingEndYear: 'End year',
      trainingCurrent: 'Currently in progress (Present)',
      eduDetailsLabel: 'Results / Details (ATPL average, first-time pass, etc.)',
      eduDetailsPlaceholder: 'ATPL theory average: 95.4% (14/14 first-time pass).',
      extrasTitle: 'Aviation Certifications & Courses',
      extrasDesc:
        'Recurrent courses (CRM, SEPT, Dangerous Goods, Security, UPRT) and additional credentials.',
      certsHeading: 'Additional Courses & Certifications',
      addCert: 'Add Certification',
      certItem: 'Certification',
      deleteCert: 'Remove certification',
      certName: 'Course / Certificate name',
      certDetail: 'Detail / Validity',
      layoutTitle: 'Page Density & Section Order',
      layoutDesc:
        'Adjust typography density to fit on 1 page and reorder or hide CV sections without deleting your form data.',
      densityHeading: 'Page density (length fit)',
      densityCompact: 'Compact (1 page)',
      densityStandard: 'Standard',
      densitySpacious: 'Spacious',
      sectionOrderHeading: 'CV section order & visibility',
      resetOrderBtn: 'Reset order',
      moveUp: 'Move section up',
      moveDown: 'Move section down',
      visibleLabel: 'Visible',
      hiddenLabel: 'Hidden',
      cvSections: {
        summary: 'Professional Summary',
        licenses: 'Licenses & Type Ratings',
        hours: 'Flight Time Summary',
        experience: 'Aviation Experience',
        otherExperience: 'Other Professional Experience',
        education: 'Flight Training & Education',
        certifications: 'Certifications & Languages',
      },
    },
    htmlEditor: {
      blocksLabel: 'ATS Blocks:',
      regenerateFromForm: 'Regenerate from form',
      regenerateTitle: 'Regenerate clean HTML using current form data and active template',
      copied: 'Copied',
      copyHtml: 'Copy HTML',
      statusLeft: 'HTML5 + CSS (Isolated preview & vector PDF export)',
      lines: 'lines',
      chars: 'chars',
    },
    preview: {
      onePage: '1 page',
      pages: (n) => `${n} pages`,
      fitOnePageBtn: 'Fit 1 page',
      fitOnePageTitle: 'Switch to compact density to help fit your CV onto 1 page',
      densityCompactShort: 'Compact',
      densityStandardShort: 'Standard',
      densitySpaciousShort: 'Spacious',
      zoomOut: 'Zoom out',
      zoomIn: 'Zoom in',
      fit: 'Fit',
      fitTitle: 'Fit to panel width',
      iframeTitle: 'Aviation resume live preview',
      pageBreak: (from, to) => `Approx. Page Break ${from} → ${to}`,
    },
    ats: {
      categories: {
        structure: 'DOM Structure & Reading Order',
        formatting: 'Typography & Technical Formatting',
        aviation: 'Airline Recruiting Checklist',
      },
      plaintextTitle: 'Exact ATS Reading Simulation',
      plaintextDesc:
        'This is how an automated parser extracts text in strict DOM order (without CSS, images, or pseudo-elements).',
      plaintextDescCoverLetter:
        'This is how an automated ATS parser extracts your cover letter text in strict DOM order.',
      words: 'words',
      chars: 'chars',
      copied: 'Copied',
      copyText: 'Copy text',
      emptyPlaintext: '(The HTML document does not contain extractable text yet)',
      heroDesc:
        'Live analysis of your current HTML: checks complex tables, conflicting columns, images/SVGs, non-standard fonts, and essential pilot recruiting data.',
      heroDescCoverLetter:
        'Live analysis of your ATS cover letter: checks formal letter structure, ideal 1-page length, parseable contact details, and target job-posting keyword alignment.',
      errors: 'errors',
      warnings: 'warnings',
      passed: 'passed',
      recommendation: 'Recommendation:',
      keywordsTitle: (found, total) => `Detected Aviation Keywords (${found}/${total})`,
      missingPrefix: 'Missing:',
    },
    profiles: {
      title: 'Saved Profiles & Backups',
      subtitle:
        'Create tailored CV versions for different airlines or fleets, or export/import .json backups.',
      close: 'Close',
      activeBadge: 'Active',
      newProfilePlaceholder: 'Profile name (e.g. Delta B737 FO)',
      createBtn: 'New Profile',
      seedLabel: 'Starting base',
      seedCurrent: 'Clone active profile',
      seedBlank: 'Clean default profile',
      switchBtn: 'Switch',
      duplicateBtn: 'Duplicate',
      renameBtn: 'Rename',
      saveRenameBtn: 'Save',
      cancelRenameBtn: 'Cancel',
      deleteBtn: 'Delete',
      deleteDisabledTitle: 'At least one profile must remain',
      exportProfileBtn: 'Export Profile (.json)',
      copySuffix: ' (Copy)',
      updatedAtLabel: 'Updated',
      backupTitle: 'Workspace Backup (.json)',
      backupDesc: 'Export all profiles as a portable .json file or restore from a backup.',
      exportWorkspaceBtn: 'Export All (.json)',
      importModeLabel: 'Import mode',
      importMerge: 'Merge (add to existing)',
      importReplace: 'Replace workspace',
      importWorkspaceBtn: 'Import .json',
      defaultNewProfileName: 'New Profile',
    },
    coverLetter: {
      title: 'ATS Cover Letter',
      desc: 'Tailor your cover letter to the airline and job posting. Header contact details and license summary sync from your active pilot profile.',
      generateFromProfileBtn: 'Generate from Profile',
      generateFromProfileTitle:
        'Pre-fill a clean ATS cover letter using your active pilot profile data',
      recipientName: 'Recipient / Hiring Team',
      companyName: 'Airline / Company',
      roleTitle: 'Target Position / Fleet',
      location: 'City / Base',
      date: 'Date',
      subject: 'Subject Line',
      salutation: 'Salutation',
      opening: 'Opening Paragraph',
      openingPlaceholder:
        'State the role applied for, license/ratings, and total flight hours...',
      body: 'Body Paragraphs',
      bodyPlaceholder:
        'Highlight operational experience, CRM/TEM, SOP adherence, and safety culture (separate paragraphs with a blank line)...',
      closing: 'Closing Paragraph',
      signature: 'Signature Name',
      targetKeywords: 'Target ATS Keywords (comma-separated)',
      targetKeywordsHint:
        'Used by the ATS Validator to score job-posting alignment (e.g. A320, ATPL, CRM, TEM, SOP, PBN).',
    },
    printModal: {
      title: 'Export 100% ATS Vector PDF',
      close: 'Close',
      introBefore: 'Native browser printing produces ',
      introStrong: '100% selectable vector text',
      introAfter:
        ' (never rasterizing your CV as an image), the most reliable format for Workday, Taleo, and airline portals.',
      step1Before: 'Under ',
      step1Strong1: 'Destination',
      step1Mid: ', choose ',
      step1Strong2: 'Save as PDF',
      step1After: '.',
      step2Before: 'Verify paper size is ',
      step2Mid: ' and scale is ',
      step2Strong2: '100% / Default',
      step3Before: 'Under ',
      step3Strong1: 'More settings',
      step3Mid1: ', disable ',
      step3Strong2: 'Headers and footers',
      step3Mid2: ' (to avoid dates or URLs on page edges) and enable ',
      step3Strong3: 'Background graphics',
      step3After: ' to preserve subtle table header shading.',
      dontShowAgain: 'Do not show this guide again',
      cancel: 'Cancel',
      confirm: 'Generate PDF now',
    },
    toasts: {
      syncedFromForm: 'HTML synced with form data',
      templateApplied: (name) => `Template applied: ${name}`,
      presetLoaded: (label) => `Profile loaded: ${label}`,
      htmlDownloaded: '.html file downloaded',
      htmlImported: (filename) => `HTML imported: ${filename}`,
      languageChanged: 'Language switched to English',
      csvImported: (rows, totalHours) =>
        `Logbook imported: ${rows} flights (${totalHours} total hrs)`,
      csvEmpty: 'No valid flight hour columns were found in the CSV file',
      csvFileTooLarge: 'File exceeds the maximum allowed size of 5 MB',
      csvTooManyRows: 'File exceeds the maximum limit of 25,000 processable rows',
      csvInvalidFileType: 'Invalid file type. Please use .csv, .tsv, or .txt',
      profileSwitched: (name) => `Switched to profile: ${name}`,
      profileCreated: (name) => `Profile created: ${name}`,
      profileDuplicated: (name) => `Profile duplicated: ${name}`,
      profileRenamed: (name) => `Profile renamed: ${name}`,
      profileDeleted: (name) => `Profile deleted: ${name}`,
      cannotDeleteLastProfile: 'At least one profile must remain in the workspace',
      coverLetterGenerated: 'Cover letter generated from active profile',
      jsonExported: '.json backup exported',
      jsonImported: (count, mode) =>
        `.json backup imported: ${count} profile(s) (${mode === 'merge' ? 'merged' : 'replaced'})`,
      jsonImportInvalidJson: 'Import failed: file is not valid JSON',
      jsonImportInvalidSchema: 'Import failed: invalid cv.pilot backup schema',
      jsonImportEmptyProfiles: 'Import failed: backup contains no profiles',
    },
    footer: {
      developedBy: 'Developed by Giovanny Durán',
      licenseLabel: 'GPL-3.0 License',
    },
    exportNames: {
      coverLetterPdfWithName: (name) => `${name} - Cover Letter ATS`,
      coverLetterPdfDefault: 'Pilot Cover Letter ATS',
      cvPdfWithName: (name) => `${name} - Pilot CV ATS`,
      cvPdfDefault: 'Pilot Resume ATS',
      coverLetterHtmlSlug: 'cover-letter',
      coverLetterHtmlDefault: 'pilot-cover-letter-ats',
      cvHtmlDefault: 'cv-piloto-ats',
  },
};

export const TRANSLATIONS: Record<Language, AppStrings> = {
  en,
  // Fallback to English until loadTranslations('es') resolves dynamically
  es: en,
};

let esLoadPromise: Promise<AppStrings> | null = null;

export function isTranslationsLoaded(lang: Language): boolean {
  return lang === 'en' || TRANSLATIONS.es !== TRANSLATIONS.en;
}

export async function loadTranslations(lang: Language): Promise<AppStrings> {
  if (lang === 'en') return TRANSLATIONS.en;
  if (TRANSLATIONS.es !== TRANSLATIONS.en) return TRANSLATIONS.es;
  if (!esLoadPromise) {
    esLoadPromise = import('./es').then((mod) => {
      TRANSLATIONS.es = mod.ES_TRANSLATIONS;
      return mod.ES_TRANSLATIONS;
    });
  }
  return esLoadPromise;
}

if (import.meta.env.VITEST) {
  const mod = await import('./es');
  TRANSLATIONS.es = mod.ES_TRANSLATIONS;
}

