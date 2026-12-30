// Form content transcribed from the Krum Fire Department paramedic FTO documents:
//  - Paramedic FTO Workbook (Field Training Objectives + Skills/Procedure Check Lists,
//    Airway Skill Check Off, Megacode Evaluation)
//  - Run Evaluation Form (FTO Call Eval)
//  - Trainee Evaluation of Field Training Officer
//  - FTO Essay
// Obvious typos in the source were corrected (e.g. "Metrnome" -> "Metronome").

// Signature slot roles: "trainee" = the session's trainee, "fto" = any FTO or admin,
// "admin" = admin accounts (EMS Administrator / Captain / Chief / Medical Director).

export const ROLES = {
  trainee: 'Trainee',
  fto: 'Field Training Officer',
  admin: 'Administrator',
};

// ---------------------------------------------------------------------------
// Field Training Objectives Workbook
// ---------------------------------------------------------------------------
export const WORKBOOK = [
  {
    module: 'Orientation Module',
    items: [
      { src: 'KFD', text: 'FTO-Program' },
      { src: 'KFD', text: 'Review and orientation of Department EMS Guidelines' },
      { src: 'KFD', text: 'Review and orientation of New Paramedic Objectives' },
      { src: 'KFD', text: 'Familiarization of district boundaries and target hazards' },
      { src: 'KFD', text: 'Review and orientation of all equipment on assigned apparatus' },
      { src: '', text: 'Review Medical Control Policies and Procedures' },
    ],
  },
  {
    module: 'Ambulance Operations',
    items: [
      { src: 'KFD', text: 'Locate and demonstrate the procedure for changing main Oxygen cylinder' },
      { src: 'KFD', text: 'Demonstrate use of stair chair' },
      { src: 'KFD', text: 'Locate splinting equipment' },
      { src: 'KFD', text: 'Know the contents of', subs: ['Trauma box', 'Medical box', 'Airway bag', 'Intubation roll'] },
      {
        src: 'KFD',
        text: 'Identify specific MICU compartments and contents',
        subs: ['Medication Compartments', 'Airway Compartment', 'Trauma Compartment', 'IV Compartment', 'Linen Compartment', 'Narcotic Compartment', 'Under seats'],
      },
      {
        src: 'KFD',
        text: 'Demonstrate procedures for weekly checks',
        subs: ['Check fluids', 'Check engine belts', 'Check battery conditions', 'Check tires', 'Hydraulic fluid level'],
      },
      {
        src: 'KFD',
        text: 'Demonstrate procedures for daily checks',
        subs: ['Check brakes', 'Check emergency warning devices', 'Check lights-emergency and non-emergency', 'Outside compartments', 'Clipboard contents'],
      },
      { src: '', text: 'Patient Handling', subs: ['Computer program'] },
    ],
  },
  {
    module: 'Inventory/Restock Guidelines',
    items: [
      { src: 'KFD', text: 'Understand and demonstrate procedures for restocking after calls' },
      { src: 'KFD', text: 'Review the restock policies for Station EMS cabinets' },
      { src: 'KFD', text: 'Review and demonstrate procedures for medication inventory' },
    ],
  },
  {
    module: 'Communications',
    items: [
      { src: 'KFD', text: 'Communications with Dispatch', subs: ['General lingo-Enroute, On scene, In district, Size up, Stage, Delayed by Train'] },
      { src: 'KFD', text: 'Types of Incidents', subs: ['Medical-routine EMS', 'Rescue-MVA’s other rescues', 'Fire-gas leaks, odor, fires, etc…'] },
      { src: 'KFD', text: 'Transporting- Mileage, Priority, Code' },
      { src: 'KFD', text: 'Refusals', subs: ['Adult', 'Minors', 'AMA’s', 'No injured form'] },
      { src: 'KFD', text: 'Other radio channels' },
      { src: 'KFD', text: 'Medical Control Communications', subs: ['Pt. Information', 'Orders', 'Online Hospitals', 'Cell phone operations'] },
      { src: 'KFD', text: 'Aero Medical', subs: ['Necessity', 'Weather information', 'Landing Zone information', 'Pt information'] },
    ],
  },
  {
    module: 'Documentation Module',
    items: [
      { src: 'KFD', text: 'Review and demonstrate procedures for completing the following', subs: ['Refusal form', 'Daily medic check sheet', 'Weekly medic check sheet'] },
      {
        src: 'KFD',
        text: 'Review and demonstrate procedures for completing Narcotics documentation',
        subs: ['Narcotics check sheet', 'Narcotics usage form', 'Narcotics transfer', 'Monthly narcotics inventory'],
      },
      {
        src: 'KFD',
        text: 'Review and demonstrate procedures for hospital paperwork',
        subs: ['Face sheets', 'ESO Tablet and Web-based', 'HIPAA Acknowledgement/Insurance release', 'Pt. Privacy Rights packet', 'Wristband', 'Pulsara'],
      },
      {
        src: 'KFD',
        text: 'Review and demonstrate procedures for completing ESO',
        subs: [
          'Basic Incident Information', 'Pickup Location', 'Destination Location', 'Basic Patient Information', 'Patient History',
          'Initial Physical Exam', 'Intervention Sequence Chart', 'Destination Assessment', 'Narrative Assistance', 'Narrative',
          'Insurance Information', 'Finalize', 'Uploading to Web or Upload to Complete Call',
        ],
      },
      { src: 'VFIS', text: 'Patient Care Documentation', subs: ['Computer program'] },
    ],
  },
  {
    module: 'District Knowledge',
    items: [
      {
        src: 'KFD',
        text: 'Hospital locations and routes',
        subs: ['Medical City Denton', 'Denton Presbyterian', 'Baylor Heart-Denton', 'Parkland Medical Center', 'Childrens Medical Center', 'Wise Health'],
      },
    ],
  },
  {
    module: 'Skills Assessment Module',
    items: [
      { src: 'KFD/TDH', text: 'Splinting-Identify and demonstrate different splinting techniques', subs: ['Board', 'Pillow', 'Traction', 'Air splints', 'Mattress'] },
      { src: 'KFD', text: 'Demonstrate use of Nitronox and indications of use' },
      {
        src: 'KFD',
        text: 'Life Pak 12- Demonstrate use of all functions',
        subs: [
          '12 lead & 15 lead with interpretation', 'Pedi O2 sensors', 'Daily check', 'Battery operations', 'Lead placement',
          'Manual vs. AED mode', 'Archives-code summary', 'Capnography', 'Carbon Monoxide', 'Transmitting ECG to Hospital', 'Transmitting to ESO',
        ],
      },
      { src: 'Med Control', text: 'Demonstrate nebulizer use and proper medications' },
      { src: 'KFD/Med Control', text: 'Identify IV set-ups and appropriate solutions for different patients' },
      { src: 'Med Control/KFD', text: 'Demonstrate proper spinal immobilization and appropriate equipment', subs: ['Longboard', 'KED', 'Pedi pak'] },
      { src: 'KFD', text: 'Identify all types of suction and uses', subs: ['Manual-V-vac', 'MICU', 'Battery-powered portable suction'] },
      {
        src: 'Med Control',
        text: 'Identify airway adjuncts and proper use',
        subs: ['Capnography', 'Video Laryngoscopy', 'I-gel', 'Immobilization', 'Cric kits', 'Intubation roll', 'Oropharyngeal and nasal trumpets', 'Chest Decompression'],
      },
      { src: 'Med Control', text: 'Demonstrate RSI/DSI' },
      { src: 'Med Control', text: 'Identify medications and proper administration techniques' },
      { src: 'KFD', text: 'Demonstrate proper stretcher operations' },
      { src: 'KFD', text: 'Demonstrate the use of Glucometer' },
      { src: 'KFD', text: 'Identify Pedi wheel and Broslow tape and their uses' },
    ],
  },
  {
    module: 'Biohazard Module',
    items: [
      { src: 'KFD', text: 'Review and explain policy' },
      { src: 'KFD', text: 'Demonstrate proper procedures for disposal of biohazards' },
      { src: 'VFIS', text: 'Blood-Borne Pathogens and Infectious Diseases', subs: ['Exposure documentation', 'Exposure form', 'Exposure chart', 'Who to contact'] },
    ],
  },
];

export const WORKBOOK_ITEM_COUNT = WORKBOOK.reduce((n, m) => n + m.items.length, 0);

// ---------------------------------------------------------------------------
// Skills / Procedure Check Lists
// ---------------------------------------------------------------------------
const STD_SIGS = [
  { key: 'trainee', label: 'Trainee Signature', role: 'trainee' },
  { key: 'fto', label: 'FTO Signature', role: 'fto' },
];

export const CHECKLISTS = [
  {
    key: 'ambulance_operations',
    title: 'Ambulance Operations',
    tasks: [
      'Disinfecting the ambulance & equipment',
      'Knows location and understands use of CAD and maps',
      'CAD-Log in, En-route, On-scene, Notes & Alerts',
      'Knows how operate lights, sirens',
      'Knows all contents of interior cabinets and benches',
      'Knows all contents of exterior storage',
      'Knows location of supply storage',
      'Knows contents of airway, trauma and medical bags',
      'Demonstrate proper cot operation, loading/unloading and battery storage',
      'Demonstrates knowledge in changing regulator for main O2/small cylinders',
      'Demonstrates use of oxygen cylinder dolly',
      'Demonstrates use of radio and cell phone operations',
      'Knows how to login to ESO',
    ],
  },
  {
    key: 'apparatus_procedure',
    title: 'Apparatus Procedure',
    tasks: [
      'Review Driving Policy',
      'Importance of Backer',
      'Daily Truck Check-Halligan',
      'Motor Monday Truck Check-Halligan',
      'Halligan Software Review',
      'Compartment Tag System',
      'Inspection and fluid level of liquid spring system',
      'Demonstrate use of liquid spring control on dash',
      'Knows how to fuel truck, DEF level and location of fuel card',
      'Knows general maintenance for truck (oil, anti-freeze, transmission oil, etc)',
      'Demonstrates knowledge to check tire pressure',
      'Knows how to wash/clean rig and location of supplies',
      'Familiar with shoreline connection/garage door opener',
      'Knows location of hidden door lock switch',
      'Knows policy if damage is done to apparatus',
    ],
  },
  {
    key: 'basic_airway',
    title: 'Basic Airway',
    tasks: ['BVM', 'OPA', 'NPA', 'King Airway/I-Gel', 'Nasal Canula', 'Non-Rebreather Mask', 'Nasal Canula-CO2', 'Nebulizer', 'CPAP'],
  },
  {
    key: 'advanced_airway',
    title: 'Advanced Airway',
    tasks: [
      'Oral Intubation Mac/Miller', 'Bougie', 'King Vision', 'Surgical Cricothyrotomy', 'Needle Cricothyrotomy',
      'Needle Decompression', 'ETCO2', 'Intubation Roll', 'Chronic Tracheostomy',
    ],
  },
  {
    key: 'cardiac_monitor',
    title: 'Cardiac Monitor',
    tasks: [
      'Automated NIBP', 'Changing BP Cuffs', 'Capnography (ETT/NC)', 'Capnography Waveform', 'ECG', '12/15 Lead', 'Transmit ECG',
      'Change Lead View', 'Change Lead Size', 'Transmit Data to Tablet', 'Access Archives', 'Defibrillation', 'AED Mode', 'Metronome',
      'Cardioversion (Sync)', 'Pacing', 'Battery Replacement', 'Restocking Supplies', 'Connecting Defibrillation Pads', 'ECG Interpretation Review',
    ],
  },
  {
    key: 'ems_reports',
    title: 'EMS Reports/Documentation',
    tasks: [
      'Refusals', 'Transports', 'Signatures', 'Flow Chart', 'Importing Vitals/ECG', 'Assessments', 'Narrative', 'Syncing Report',
      'Faxing Report to Hospital', 'Minors', 'Parent/Guardian/Schools Consent', 'What constitutes a patient?', 'ESO System',
      'EMS Report Completion at end of shift', 'Multi-patient form', 'How to add attachments from scan',
      'Computer failure (paper form, phone)', 'ESO software update on laptop',
    ],
  },
  {
    key: 'equipment',
    title: 'Equipment',
    tasks: [
      'Glucometer Use & Testing', 'Manual Blood Pressure', 'Thermometer Oral/Rectal/Temporal', 'Suction Soft and Rigid', 'LUCAS', 'CPAP',
      'Extrication Equipment', 'Trauma Tourniquet', 'Personal Protective Equipment (N95, Face Mask, Gloves, Gown)',
    ],
  },
  {
    key: 'hospitals',
    title: 'Hospitals',
    tasks: [
      'Locations of Area Hospitals', 'Capabilities (Cardiac, Stroke, Burn and Trauma)', 'Phone Report', 'Nurse Report', 'Fax Report',
      'Signatures', 'Facesheet', 'HIPAA Compliance with Facesheet', 'Door Codes', 'Transportation Guidelines pg 11', 'Aero-Medical Transport Guidelines',
    ],
  },
  {
    key: 'immobilization',
    title: 'Immobilization',
    tasks: [
      'Long Spine Board', 'Pedi Board', 'Scoop Stretcher', 'KED', 'Vacuum Mattress', 'Vacuum Splint', 'Stair Chair', 'Traction Splint',
      'Car Seat in Rear of Ambulance', 'Rigid Splint', 'Pillow Splint', 'Sam Splint', 'Adult C-Collar', 'Pedi C-Collar', 'Vacuum C-Collar',
    ],
  },
  {
    key: 'iv_access',
    title: 'IV Access',
    tasks: [
      'Peripheral IV Catheterization', 'Huber Needle', 'EZ IO', 'Umbilical Vein Catheterization', 'Dialysis Catheter Access',
      'External Jugular Vein Access', 'PICC/Central Line Access',
    ],
  },
  {
    key: 'narcotics',
    title: 'Narcotics',
    tasks: ['Pain Control', 'Administration', 'NCCO2', 'Daily Check Off', 'Replacement', 'Wasting', 'Forms'],
  },
  {
    key: 'other',
    title: 'Other',
    tasks: [
      'TASER Barb Removal', 'Physical Restraints', 'Vaginal Birth Delivery', 'Induced Hypothermia', 'Infection Control Exposure',
      'Exposure Reporting Procedure and Form', 'MCI Triage Tags', 'DNR', 'Cessation of Efforts', 'State Inspection', 'EMS SOP’s Review & Location',
    ],
  },
  {
    key: 'rsi_dsi',
    title: 'RSI/DSI Procedure',
    tasks: ['Adult', 'Pediatric', 'Medications', 'DSI Procedures'],
  },
  {
    key: 'release',
    title: 'Checklist for Release',
    tasks: [
      'Skills/Procedure Check List', 'Cadaver Lab', 'Run Review Sheets', 'FTO Review Sheets', 'Protocol Exam', 'Skills Exam',
      'Medical Director Review', 'EMS Administrator Review', 'FTO Release Letter', 'Evaluation Form of FTO', 'Second FTO Release',
    ],
    signatures: [
      ...STD_SIGS,
      { key: 'ems_admin', label: 'EMS Administrator Signature', role: 'admin' },
      { key: 'medical_director', label: 'Medical Director Signature', role: 'admin' },
    ],
  },
].map((c) => ({ signatures: STD_SIGS, ...c }));

export const checklistByKey = (key) => CHECKLISTS.find((c) => c.key === key);

// ---------------------------------------------------------------------------
// Paramedic Airway Skill Check Off
// ---------------------------------------------------------------------------
export const AIRWAY = {
  title: 'Paramedic Airway Skill Check Off',
  intro:
    'The goal of this airway skill is to perform repetitive motions when securing an airway on a patient. The FTO(s) should present the paramedic with various scenarios and patient locations to challenge their skills and assess their performance. The paramedic shall complete a minimum of 20 successful airway skills on the manikin (15 with 1st FTO and 5 with 2nd FTO). Document all pass and fail attempts.',
  required: 20,
  requiredFto1: 15,
  requiredFto2: 5,
};

// ---------------------------------------------------------------------------
// Paramedic Megacode Evaluation (ratings 1-5)
// ---------------------------------------------------------------------------
export const MEGACODE = {
  title: 'Paramedic Megacode Evaluation',
  sections: [
    { title: 'Scene Assessment & Safety', criteria: ['Scene size-up and safety', 'BSI/PPE applied', 'Mechanism of injury/nature of illness identified'] },
    {
      title: 'Patient Assessment',
      criteria: [
        'Primary Assessment (ABCs) completed systematically',
        'Vital signs obtained and interpreted correctly',
        'Secondary Assessment thorough and appropriate',
        'History gathering (SAMPLE/OPQRST) complete',
        'Ongoing reassessments performed',
      ],
    },
    {
      title: 'Diagnosis & Clinical Decision Making',
      criteria: ['Differential diagnosis formulated appropriately', 'Working diagnosis accurate', 'Treatment priorities established correctly'],
    },
    {
      title: 'ECG',
      criteria: ['Cardiac monitor applied appropriately', 'Rhythm identified correctly', 'Clinical significance of rhythm understood', '12/15-lead ECG interpreted correctly'],
    },
    {
      title: 'Medication Administration',
      criteria: [
        'Appropriate medication selection',
        'Correct dosage calculated',
        'Proper route administration',
        'Contraindications/indications verified',
        'Six rights of medication administration followed',
      ],
    },
    {
      title: 'Skills Performance',
      criteria: ['Airway management appropriate and effective', 'IV/IO access obtained successfully', 'Advanced skills performed correctly (intubation, decompression, etc.)'],
    },
    {
      title: 'CPR & Resuscitation',
      criteria: [
        'High-quality CPR performed/directed',
        'Appropriate compression depth and rate',
        'Minimizes interruptions in compressions',
        'Applies LUCAS correctly',
        'Defibrillation performed appropriately',
        'ACLS/PALS algorithms followed correctly',
      ],
    },
    {
      title: 'Leadership & Task Delegation',
      criteria: [
        'Clear and effective communication with team',
        'Appropriate task delegation to crew members',
        'Leadership role established and maintained',
        'Team resources utilized efficiently',
        'Situational awareness maintained',
      ],
    },
    {
      title: 'Transport Decision',
      criteria: [
        'Appropriate facility destination selected',
        'Transport priority determined correctly',
        'Mechanism of injury/nature of illness identified',
        'Medical control contacted when appropriate',
        'Hospital report accurately given',
      ],
    },
  ],
  narratives: ['Strengths', 'Areas for Improvement', 'Recommendations', 'Overall Assessment'],
  outcomes: ['Pass', 'Requires additional training in specific areas', 'Fail'],
  signatures: [
    { key: 'fto', label: 'FTO Signature', role: 'fto' },
    { key: 'trainee', label: 'Trainee Signature', role: 'trainee' },
  ],
};

// ---------------------------------------------------------------------------
// Run Evaluation Form (scores 0-3)
// ---------------------------------------------------------------------------
export const RUN_EVAL = {
  title: 'Run Evaluation Form',
  levels: ['Unsatisfactory', 'Needs Improvement', 'Satisfactory', 'Excellent'],
  sections: [
    {
      title: 'Scene Management',
      subtitle: 'Scene Survey & Safety Considerations',
      items: [
        {
          key: 'direction',
          title: 'Direction of Team Members',
          desc: ['Failed to provide direction to team members', 'Poor direction of team members', 'Management technique needs improvement', 'Functioned well as a team leader'],
        },
        {
          key: 'interaction',
          title: 'Interaction with Patient / Fire / Bystanders',
          desc: [
            'Rude, abrupt, and/or unprofessional conduct (Please call EMS Administrator)',
            'Lack of consideration or harsh conversation with patient and/or other personnel',
            'Established a rapport with patients and bystanders',
            'Obtained report from on scene bystanders and/or first responders and established rapport with the patient',
          ],
        },
      ],
    },
    {
      title: 'Patient Assessment / Treatment (Overall)',
      items: [
        {
          key: 'primary',
          title: 'Perform a rapid primary assessment',
          desc: [
            'Routinely omitted portions of the assessment or failed to intervene when necessary',
            'Routinely performed primary assessment but was slow to identify or intervene',
            'Routinely performed primary assessment in a reasonable time',
            'Demonstrates organized assessment with rapid intervention where necessary',
          ],
        },
        {
          key: 'moi_hpi',
          title: 'Correctly identify the mechanism of injury and/or HPI',
          desc: [
            'Disorganized assessments; failure to obtain pertinent medical/injury history',
            'Obtained an adequate history, but was slow in doing so',
            'Performed secondary assessment/history in a reasonable time frame',
            'Gathered information efficiently even in difficult situations',
          ],
        },
        {
          key: 'exam',
          title: 'Perform an appropriate physical exam when indicated',
          desc: [
            'Failed to perform a physical exam and/or findings were not accurate',
            'Inconsistent in performance of exam; accurate findings',
            'Performed exam pertinent to patient’s complaint; accurate findings',
            'Performed exam as indicated and was able to detect subtle findings',
          ],
        },
        {
          key: 'transport',
          title: 'Correctly make a transport decision',
          desc: [
            'Failed to identify patient status and transport mode',
            'Recognized patient status, but identified status incorrectly',
            'Used good judgment in status and transportation decision making',
            'Quick and Accurate identification of status and transport mode',
          ],
        },
        {
          key: 'treat',
          title: 'Correctly treat identified patient problems',
          desc: [
            'Provided some, but not all indicated treatment',
            'Failed to prioritize treatment for identified problems',
            'Provided appropriate treatment for identified problems',
            'Provided appropriate treatment in a logical and efficient manner',
          ],
        },
        {
          key: 'airway',
          title: 'Airway Maintenance',
          desc: [
            'Failed to recognize need for airway intervention',
            'Performed airway intervention, but slow to recognize need or made multiple attempts',
            'Performed needed interventions, but could improve organization or technique',
            'Successfully performed airway procedure using excellent technique and organization',
          ],
        },
        {
          key: 'circulation',
          title: 'Circulation IV/IO',
          desc: ['Failed to establish an IV or used poor aseptic technique', '', 'Established IV with aseptic technique; multiple attempts', 'Excellent technique / timely establishment of IV'],
        },
        {
          key: 'meds',
          title: 'Medications / Medical Command',
          desc: [
            'Unfamiliar with medications not able to correctly identify indications, dosages, etc.',
            'Slow to recognize appropriate drug',
            'Adequately familiar with medications; initiated standing orders in a timely manner',
            'Excellent knowledge of medications; appropriately contacted on-line medical control where necessary',
          ],
        },
        {
          key: 'ecg',
          title: 'ECG Interpretation 12/15 Lead',
          desc: [
            'Unable to identify common cardiac rhythms',
            'Slow to recognize and identify a standard rhythm',
            'Able to identify standard rhythms - static and dynamic',
            'Able to identify difficult rhythms quickly and accurately',
          ],
        },
        {
          key: 'documentation',
          title: 'Documentation',
          desc: [
            'Unfamiliar with patient reporting software',
            'EPCR is unorganized and needs improvement',
            'Able to complete EPCR with little assistance',
            'Able to complete EPCR by themselves',
          ],
        },
      ],
    },
  ],
  note: 'Skills that are not specifically listed on this form should be credited in the appropriate area. Intraosseous under Circulatory, Defibrillation/Pacing under ECG Interpretation, and explained in the space provided below.',
  question: 'Would the Paramedic be able to handle the roles and responsibilities of a Paramedic confidently without assistance from another ALS provider?',
  signatures: [
    { key: 'trainee', label: 'Paramedic Trainee Signature', role: 'trainee' },
    { key: 'preceptor', label: 'Preceptor Signature', role: 'fto' },
    { key: 'ems_admin', label: 'EMS Administrator Approval', role: 'ems_admin' },
  ],
};
export const RUN_EVAL_ITEMS = RUN_EVAL.sections.flatMap((s) => s.items);

// ---------------------------------------------------------------------------
// Trainee Evaluation of Field Training Officer
// ---------------------------------------------------------------------------
export const TRAINEE_FTO_EVAL = {
  title: 'Trainee Evaluation of Field Training Officer',
  questions: [
    { q: 'I felt that the FTO spent an adequate amount of time training me?', explainIf: 'no' },
    { q: 'I feel that the FTO was adequately prepared to train me?', explainIf: 'no' },
    { q: 'Is there anything your FTO could do to improve his/her training?', explainIf: 'yes' },
    { q: 'Do you feel your FTO listened to your concerns and questions and took appropriate time and action to resolve them?', explainIf: 'no' },
    { q: 'I feel adequately prepared to be released for independent duty?', explainIf: 'no' },
    { q: 'I understand the expectations of me once I am released for independent duty?', explainIf: 'no' },
    { q: 'I understand that if I feel my training has been inadequate, I must voice that grievance prior to my final evaluation.', explainIf: 'no' },
  ],
  signatures: [{ key: 'trainee', label: 'Signature', role: 'trainee' }],
};

// ---------------------------------------------------------------------------
// FTO Essay
// ---------------------------------------------------------------------------
export const ESSAY = {
  title: 'FTO Essay',
  purpose:
    'The paramedic trainee shall research an EMS topic of their choosing and write an educational essay over that subject. The purpose of this essay is to demonstrate the ability of the paramedic trainee to research information to better their EMS knowledge in order to be able to provide better care to their patients in the field. This is also to promote discipline in staying on task of completing this self paced essay assignment by the time their FTO taskbook is set to be submitted for review and approval. The essay will be submitted at the time their FTO taskbook is submitted for review, and will be assessed by the EMS Captain. It is recommended that the paramedic trainee utilize their assigned FTO for guidance and peer review of the essay prior to submission.',
  criteria: [
    'Paramedic Trainee name, rank, FTO and shift listed on cover page',
    'Times New Roman, size 12 font, double spaced',
    'Clearly outlines topic of discussion and research',
    'Proper grammar and spelling',
    'At least two cited sources listed on a reference page',
    'Minimum of 4 pages',
    'Relevance to Krum Fire Department EMS Protocols and Patient Care',
  ],
  signatures: [
    { key: 'trainee', label: 'Trainee Submission Signature', role: 'trainee' },
    { key: 'fto_review', label: 'FTO Peer Review (optional)', role: 'fto', optional: true },
    { key: 'captain', label: 'EMS Captain Assessment', role: 'admin' },
  ],
};

// ---------------------------------------------------------------------------
// Workbook cover / Documentation of Completion
// ---------------------------------------------------------------------------
export const COMPLETION = {
  title: 'Documentation of Completion',
  blurb:
    'This workbook outlines what the Krum Fire Department feels must be covered before a probationary EMT or paramedic is released for unsupervised duty. Upon completion, a copy of this signed coversheet must be given to the Krum Fire Department EMS Coordinator for your file.',
  signatures: [
    { key: 'fto', label: 'Signature of FTO Certifying Completion', role: 'fto' },
    { key: 'ems_admin', label: 'EMS Administrator Certifying Completion', role: 'admin' },
    { key: 'asst_chief', label: 'Assistant Fire Chief Certifying Completion', role: 'admin' },
  ],
  trainingDivision: ['Date completed', 'Received by', 'Reviewed by', 'EMS Coordinator', 'CC to Personnel file'],
};

// Signature slots required to sign off the workbook's training objectives page as a whole.
export const WORKBOOK_SIGS = [
  { key: 'trainee', label: 'Trainee Signature', role: 'trainee' },
  { key: 'fto', label: 'FTO Signature', role: 'fto' },
];

// ---------------------------------------------------------------------------
// Document types
// ---------------------------------------------------------------------------
export const DOC_TYPES = {
  completion: { label: 'Cover / Documentation of Completion', singleton: true, sigs: () => COMPLETION.signatures },
  workbook: { label: 'Field Training Objectives', singleton: true, sigs: () => WORKBOOK_SIGS },
  checklist: { label: 'Skills/Procedure Check List', singleton: true, sigs: (doc) => checklistByKey(doc.key)?.signatures || STD_SIGS },
  airway: { label: 'Airway Skill Check Off', singleton: true, sigs: () => [{ key: 'trainee', label: 'Trainee Signature', role: 'trainee' }, { key: 'fto', label: 'FTO Signature', role: 'fto' }] },
  megacode: { label: 'Megacode Evaluation', singleton: false, sigs: () => MEGACODE.signatures },
  run_eval: { label: 'Run Evaluation', singleton: false, sigs: () => RUN_EVAL.signatures },
  trainee_fto_eval: { label: 'Trainee Evaluation of FTO', singleton: true, sigs: () => TRAINEE_FTO_EVAL.signatures },
  essay: { label: 'FTO Essay', singleton: true, sigs: () => ESSAY.signatures },
};

export function docTitle(doc) {
  if (doc.type === 'checklist') return `Check List: ${checklistByKey(doc.key)?.title || doc.key}`;
  if (doc.type === 'run_eval') return `Run Evaluation${doc.data?.run_number ? ` #${doc.data.run_number}` : ''}${doc.data?.date ? ` (${doc.data.date})` : ''}`;
  if (doc.type === 'megacode') return `Megacode${doc.data?.scenario ? `: ${doc.data.scenario}` : ''}${doc.data?.date ? ` (${doc.data.date})` : ''}`;
  return DOC_TYPES[doc.type]?.label || doc.type;
}

// Documents created automatically with every new FTEP session.
export function initialDocuments() {
  return [
    { type: 'completion', key: 'main', data: {} },
    { type: 'workbook', key: 'main', data: { items: {} } },
    ...CHECKLISTS.map((c) => ({ type: 'checklist', key: c.key, data: { tasks: {} } })),
    { type: 'airway', key: 'main', data: { rows: [] } },
    { type: 'trainee_fto_eval', key: 'main', data: { answers: {} } },
    { type: 'essay', key: 'main', data: { criteria: {} } },
  ];
}

// Run evaluations waiting for the EMS administrator: trainee and preceptor have signed, EMS admin has not.
export function awaitingEmsReview(doc, signatures) {
  if (doc.type !== 'run_eval') return false;
  const has = (slot) => signatures.some((g) => g.document_id === doc.id && g.slot === slot);
  return has('trainee') && has('preceptor') && !has('ems_admin');
}

// EMS administrators are FTOs or administrators an administrator has marked as such.
export const isEmsAdmin = (p) => !!p && !p.disabled && (p.role === 'fto' || p.role === 'admin') && p.ems_admin === true;

export function requiredSigsSigned(doc, signatures) {
  const sigs = DOC_TYPES[doc.type].sigs(doc).filter((s) => !s.optional);
  return sigs.every((s) => signatures.some((g) => g.document_id === doc.id && g.slot === s.key));
}
