export const FAQ_ITEMS = [
  {
    question: 'What is WaterWatch AI?',
    answer:
      'WaterWatch AI is a civic platform for exploring public water-issue reports, viewing rainfall forecast context, and submitting authenticated reports for administrator review.',
  },
  {
    question: 'Can I explore the map without registering?',
    answer:
      'Yes. The public map, filters, marker details, and weather intelligence are available without an account. Sign-in is required only to submit or track your own reports.',
  },
  {
    question: 'How do I report a water problem?',
    answer:
      'Choose Report an Issue. If you are not signed in, you will be redirected to login or registration, then returned to the guided report form. Citizens can submit leakage, shortage, drainage, waterlogging, or other water issues with a location and optional photo.',
  },
  {
    question: 'What do the different map colors mean?',
    answer:
      'Red is flooding or waterlogging, blue is water leakage, orange is blocked drainage, purple is water shortage, green is a resolved report, and yellow is used only for rainfall forecast context. Yellow does not mean a street is flooded.',
  },
  {
    question: 'Does rainfall automatically mean an area is flooded?',
    answer:
      'No. Weather cards and rain alerts come from forecast data. Waterlogging appears on the map only when a citizen report exists. A rain forecast is not proof of flooding.',
  },
  {
    question: 'How can I track my complaint?',
    answer:
      'After signing in as a citizen, open My reports to follow status history from submission through review, assignment, field work, and resolution.',
  },
  {
    question: 'Can I upload images with my report?',
    answer:
      'Yes. The report form accepts JPEG, PNG, or WebP images up to 5 MB. Photos are optional, stored through the backend image service, and shown on authorized report pages.',
  },
  {
    question: 'How does AI analyze a report?',
    answer:
      'After submission, the backend can suggest a category, summary, and priority for administrator review. AI output is advisory and is not a final operational decision.',
  },
  {
    question: 'Can I report a problem from my current location?',
    answer:
      'Yes. On the public map you can use current location if you grant browser permission. On the report form, citizens can capture GPS or place a pin on the map.',
  },
  {
    question: 'Is my personal information visible publicly?',
    answer:
      'No. Public map data is anonymized. Reporter identity, phone numbers, private notes, and full complaint descriptions are not shown on the public map.',
  },
  {
    question: 'How do NGO donations work?',
    answer:
      'Verified NGOs can publish administrator-approved bank details. Donations go directly to that NGO account. WaterWatch AI does not process payments.',
  },
  {
    question: 'How do Smart Rain Alerts work?',
    answer:
      'Citizens can optionally save a preferred location and enable alerts. The backend checks real forecasts and creates a notification when configured rainfall conditions are expected. A rain alert is not a flood confirmation.',
  },
];

export const CHAT_TOPICS = [
  {
    id: 'how-it-works',
    label: 'How WaterWatch AI works',
    answer:
      'Visitors can explore the public map and weather. Citizens sign in to submit a report with location and optional photo. The backend stores the report, attaches weather context, and may add AI suggestions. Administrators review the case, assign field workers, and update status until resolution.',
  },
  {
    id: 'leakage',
    label: 'How to report water leakage',
    answer:
      'Sign in, open Report an Issue, choose Water Leakage, describe the leak, set the map location, and optionally add a photo. Track progress later from My reports.',
  },
  {
    id: 'waterlogging',
    label: 'How to report waterlogging',
    answer:
      'Sign in and submit a Waterlogging / Flooding report with the affected location and a clear description. Rain forecast on the public page is separate from a submitted waterlogging report.',
  },
  {
    id: 'drainage',
    label: 'How to report blocked drainage',
    answer:
      'Use Report an Issue, select Blocked Drainage, describe the blockage, and pin the drain or street location. Add a photo if it is safe to do so.',
  },
  {
    id: 'shortage',
    label: 'How to report water shortage',
    answer:
      'Submit a Water Shortage report after signing in. Include how long supply has been affected and the area or landmark.',
  },
  {
    id: 'map',
    label: 'How to explore the public map',
    answer:
      'Open the landing page map to pan, zoom, search Karachi areas, use current location, filter categories, and click markers. No account is required.',
  },
  {
    id: 'colors',
    label: 'How to understand map colors',
    answer:
      'Marker colors follow report category or resolved status. Yellow rain context is a weather layer, not a flood confirmation.',
  },
  {
    id: 'rain',
    label: 'How to understand rainfall information',
    answer:
      'Weather cards show provider, temperature, precipitation, and rain probability for the selected location. These values are forecasts and do not prove that flooding has occurred.',
  },
  {
    id: 'track',
    label: 'How to track a submitted complaint',
    answer:
      'Sign in as the citizen who submitted the report and open My reports. Status history shows each review and assignment step.',
  },
  {
    id: 'support',
    label: 'How to contact support',
    answer:
      'WaterWatch AI is a hackathon prototype and does not dispatch emergency services. For immediate danger, contact local emergency services. For platform questions, sign in and use your report thread when an administrator requests more information.',
  },
];
