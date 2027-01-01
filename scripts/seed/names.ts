/* eslint-disable unicorn/numeric-separators-style -- coordinates and prices read better plain */
/** Vocabulary for the sample data. Every person and company is invented. */
export const FIRST_NAMES =
  'Aarav Aditi Akhil Amal Anjali Anu Arjun Asha Bijoy Chitra Deepa Dev Divya Farhan Fathima Gautam Geetha Gokul Hari Ishaan Jaya Jithin Kavya Kiran Lakshmi Leela Manoj Meera Mohan Nadia Naveen Neha Nikhil Nisha Omar Pooja Pranav Priya Rahul Rajesh Rekha Rohan Sajan Sandhya Sanjay Shreya Sneha Suresh Swathi Tara Thomas Uma Varun Veena Vikram Vishnu Yamini Zara Zubair Ritu'.split(
    ' '
  );
export const LAST_NAMES =
  'Nair Menon Pillai Varma Iyer Kurian Mathew Thomas Rao Reddy Shetty Das Bose Khan Ali George Joseph Krishnan Sharma Patel'.split(
    ' '
  );

export const PROJECTS = [
  ['Lakeshore Residences', 'RESIDENTIAL', 'Kochi', 'Kerala', 9.9816, 76.2999],
  ['Meridian Tech Park', 'COMMERCIAL', 'Kochi', 'Kerala', 10.0159, 76.3419],
  ['Harbour Point Mall', 'COMMERCIAL', 'Kozhikode', 'Kerala', 11.2588, 75.7804],
  [
    'Green Valley Villas',
    'RESIDENTIAL',
    'Thrissur',
    'Kerala',
    10.5276,
    76.2144,
  ],
  [
    'Riverside Flyover',
    'INFRASTRUCTURE',
    'Chennai',
    'Tamil Nadu',
    13.0827,
    80.2707,
  ],
  [
    'Sunrise Public School',
    'INSTITUTIONAL',
    'Coimbatore',
    'Tamil Nadu',
    11.0168,
    76.9558,
  ],
  [
    'Northgate Warehouse',
    'INDUSTRIAL',
    'Chennai',
    'Tamil Nadu',
    13.1067,
    80.097,
  ],
  ['Skyline Towers', 'RESIDENTIAL', 'Pune', 'Maharashtra', 18.5204, 73.8567],
  [
    'City General Hospital Annex',
    'INSTITUTIONAL',
    'Kochi',
    'Kerala',
    9.9667,
    76.2425,
  ],
  [
    'Palm Grove Mixed Use',
    'MIXED_USE',
    'Thiruvananthapuram',
    'Kerala',
    8.5241,
    76.9366,
  ],
  [
    'Eastline Metro Depot',
    'INFRASTRUCTURE',
    'Bengaluru',
    'Karnataka',
    12.9716,
    77.5946,
  ],
  [
    'Cedar Business Centre',
    'COMMERCIAL',
    'Kottayam',
    'Kerala',
    9.5916,
    76.5222,
  ],
  ['Hilltop Resort Phase 2', 'OTHER', 'Munnar', 'Kerala', 10.0889, 77.0595],
  ['Coral Heights', 'RESIDENTIAL', 'Kannur', 'Kerala', 11.8745, 75.3704],
] as const;
export const PROJECT_STATUSES =
  'open open open open open approved open upcoming onHold open upcoming open completed closed'.split(
    ' '
  );

export const DEPARTMENTS: [string, string[], string][] = [
  [
    'Projects',
    ['Project Manager', 'Assistant Project Manager', 'Planning Engineer'],
    'PROJECT_MANAGER',
  ],
  [
    'Site Execution',
    ['Site Engineer', 'Senior Site Engineer', 'Site Supervisor'],
    'SITE_ENGINEER',
  ],
  ['Quality', ['QA Engineer', 'QC Inspector'], 'QA_ENGINEER'],
  ['Safety', ['Safety Officer', 'Safety Steward'], 'SAFETY_OFFICER'],
  ['Stores', ['Store Keeper', 'Stores Assistant'], 'STORE_KEEPER'],
  ['Human Resources', ['HR Executive', 'HR Manager'], 'HR_ADMIN'],
  ['Finance', ['Accountant', 'Finance Manager', 'Billing Engineer'], ''],
];

/** name, unit, HSN, GST %, typical unit cost in rupees, typical order size */
export const MATERIALS: [string, string, string, number, number, number][] = [
  ['OPC 53 Grade Cement', 'bag', '2523', 18, 390, 600],
  ['PPC Cement', 'bag', '2523', 18, 360, 500],
  ['TMT Bar 8 mm', 'kg', '7214', 18, 62, 4000],
  ['TMT Bar 10 mm', 'kg', '7214', 18, 61, 4000],
  ['TMT Bar 12 mm', 'kg', '7214', 18, 60, 5000],
  ['TMT Bar 16 mm', 'kg', '7214', 18, 60, 5000],
  ['TMT Bar 20 mm', 'kg', '7214', 18, 59, 4000],
  ['TMT Bar 25 mm', 'kg', '7214', 18, 59, 3000],
  ['Binding Wire', 'kg', '7217', 18, 78, 300],
  ['M-Sand', 'm3', '2505', 5, 1650, 80],
  ['P-Sand', 'm3', '2505', 5, 1900, 50],
  ['Aggregate 20 mm', 'm3', '2517', 5, 1450, 90],
  ['Aggregate 12 mm', 'm3', '2517', 5, 1400, 60],
  ['Aggregate 6 mm', 'm3', '2517', 5, 1250, 40],
  ['Ready Mix Concrete M25', 'm3', '3824', 18, 5200, 70],
  ['Ready Mix Concrete M30', 'm3', '3824', 18, 5600, 70],
  ['Ready Mix Concrete M40', 'm3', '3824', 18, 6300, 50],
  ['Solid Concrete Block 200 mm', 'nos', '6810', 18, 48, 3000],
  ['Solid Concrete Block 100 mm', 'nos', '6810', 18, 32, 3000],
  ['AAC Block 200 mm', 'nos', '6810', 12, 92, 1500],
  ['Wire Cut Brick', 'nos', '6904', 12, 11, 8000],
  ['Shuttering Plywood 12 mm', 'sheet', '4412', 18, 1350, 120],
  ['Steel Shuttering Plate', 'nos', '7308', 18, 1900, 80],
  ['Adjustable Steel Prop', 'nos', '7308', 18, 980, 150],
  ['Scaffolding Pipe 40 NB', 'm', '7306', 18, 290, 400],
  ['Scaffolding Coupler', 'nos', '7308', 18, 85, 500],
  ['Structural Steel ISMB 300', 'kg', '7216', 18, 74, 3000],
  ['MS Plate 10 mm', 'kg', '7208', 18, 68, 1500],
  ['Welding Electrode 3.15 mm', 'box', '8311', 18, 420, 30],
  ['Waterproofing Membrane', 'm2', '6807', 18, 310, 500],
  ['Integral Waterproofing Compound', 'litre', '3824', 18, 145, 200],
  ['Crystalline Waterproof Coating', 'kg', '3214', 18, 210, 200],
  ['Curing Compound', 'litre', '3824', 18, 75, 400],
  ['Concrete Admixture', 'litre', '3824', 18, 95, 400],
  ['Gypsum Plaster', 'bag', '2520', 5, 330, 300],
  ['Ready Mix Plaster', 'bag', '3824', 18, 280, 400],
  ['Vitrified Tile 600x600', 'm2', '6907', 18, 620, 500],
  ['Anti-skid Tile 300x300', 'm2', '6907', 18, 480, 250],
  ['Granite Slab 18 mm', 'm2', '6802', 18, 1850, 120],
  ['Tile Adhesive', 'bag', '3214', 18, 410, 200],
  ['Tile Grout', 'kg', '3214', 18, 95, 100],
  ['Gypsum Board 12.5 mm', 'sheet', '6809', 18, 480, 200],
  ['GI Ceiling Channel', 'm', '7216', 18, 65, 600],
  ['Acrylic Emulsion Interior', 'litre', '3209', 18, 310, 300],
  ['Exterior Weather Coat', 'litre', '3209', 18, 390, 300],
  ['Wall Putty', 'bag', '3214', 18, 820, 120],
  ['Primer', 'litre', '3209', 18, 180, 200],
  ['uPVC Window Frame', 'nos', '3925', 18, 7200, 40],
  ['Flush Door 35 mm', 'nos', '4418', 18, 3900, 40],
  ['Fire Rated Door', 'nos', '7308', 18, 21500, 8],
  ['Toughened Glass 10 mm', 'm2', '7007', 18, 1650, 80],
  ['CPVC Pipe 25 mm', 'm', '3917', 18, 118, 600],
  ['PVC Pipe 110 mm', 'm', '3917', 18, 265, 300],
  ['GI Pipe 50 mm', 'm', '7306', 18, 540, 150],
  ['Ball Valve 25 mm', 'nos', '8481', 18, 640, 60],
  ['Wall Mounted WC', 'nos', '6910', 18, 9800, 25],
  ['Wash Basin', 'nos', '6910', 18, 3600, 25],
  ['Copper Wire 2.5 sqmm', 'm', '8544', 18, 34, 3000],
  ['Copper Wire 4 sqmm', 'm', '8544', 18, 54, 2000],
  ['Armoured Cable 35 sqmm', 'm', '8544', 18, 690, 200],
  ['PVC Conduit 25 mm', 'm', '3917', 18, 28, 2000],
  ['MCB 16 A', 'nos', '8536', 18, 210, 150],
  ['Distribution Board 12 Way', 'nos', '8537', 18, 4200, 15],
  ['LED Panel Light', 'nos', '9405', 12, 890, 120],
  ['Cable Tray 300 mm', 'm', '7326', 18, 620, 150],
  ['Sprinkler Head', 'nos', '8424', 18, 260, 200],
  ['Fire Hose Reel', 'nos', '8424', 18, 5400, 8],
  ['GI Duct Sheet', 'kg', '7210', 18, 92, 900],
  ['Chilled Water Pipe Insulation', 'm', '4008', 18, 240, 250],
  ['Diesel', 'litre', '2710', 18, 94, 500],
  ['Safety Helmet', 'nos', '6506', 18, 240, 100],
  ['Safety Harness', 'nos', '6307', 18, 1650, 30],
  ['Safety Shoes', 'pair', '6403', 18, 980, 60],
  ['High Visibility Vest', 'nos', '6211', 5, 160, 100],
  ['Barricade Tape', 'roll', '3919', 18, 190, 50],
  ['Geotextile', 'm2', '5603', 12, 68, 800],
  ['Bitumen VG 30', 'kg', '2713', 18, 58, 2500],
  ['Kerb Stone', 'nos', '6810', 18, 210, 300],
  ['Paver Block 60 mm', 'm2', '6810', 18, 520, 400],
  ['Expansion Joint Filler', 'm', '3921', 18, 130, 150],
];

export const VENDOR_STEMS =
  'Malabar Periyar Nilgiri Coastal Deccan Anchor Vertex Summit Keystone Pioneer Southern Evergreen Granite Crescent Orbit Pinnacle Unity Horizon Trident Zenith'.split(
    ' '
  );
export const VENDOR_LINES: [string, string][] = [
  ['Cements', 'MATERIALS'],
  ['Steel Traders', 'MATERIALS'],
  ['Aggregates', 'MATERIALS'],
  ['Equipment Rentals', 'EQUIPMENTS'],
  ['Electricals', 'MATERIALS'],
  ['Tiles and Sanitary', 'MATERIALS'],
  ['Logistics', 'TRANSPORT'],
  ['Testing Services', 'SERVICES'],
  ['Hardware', 'MATERIALS'],
  ['Site Supplies', 'OTHERS'],
];

export const PHASES: [string, string[]][] = [
  [
    'Mobilisation and Site Setup',
    [
      'Site clearance',
      'Temporary fencing',
      'Site office setup',
      'Survey and setting out',
      'Temporary power and water',
    ],
  ],
  [
    'Earthwork and Foundation',
    [
      'Excavation',
      'Anti-termite treatment',
      'PCC bed',
      'Footing reinforcement',
      'Footing concrete',
    ],
  ],
  [
    'Structure',
    [
      'Ground floor columns',
      'First floor slab',
      'Second floor slab',
      'Staircase',
      'Roof slab',
    ],
  ],
  [
    'Masonry and Plaster',
    [
      'External block work',
      'Internal partitions',
      'Lintels',
      'Internal plaster',
      'External plaster',
    ],
  ],
  [
    'Plumbing and Electrical',
    [
      'Conduit and wiring',
      'Water supply piping',
      'Drainage piping',
      'Distribution boards',
      'Fire fighting lines',
    ],
  ],
  [
    'Finishes',
    [
      'Floor tiling',
      'Wall tiling',
      'False ceiling',
      'Internal painting',
      'Doors and windows',
    ],
  ],
  [
    'External Works',
    [
      'Compound wall',
      'Storm water drain',
      'Paving',
      'Landscaping',
      'Gate and signage',
    ],
  ],
  [
    'Testing and Handover',
    [
      'Fire system test',
      'Electrical testing',
      'Snag list',
      'As-built drawings',
      'Client handover',
    ],
  ],
];

export const TASKS =
  'Check column shutter alignment|Pour first floor slab|Cube test for M30 concrete|Mark internal partition layout|Fix window frames on level 2|Install temporary lighting|Cure roof slab|Lay floor tiles in lobby|Submit weekly progress report|Arrange crane for steel erection|Test water supply lines|Paint stairwell|Backfill plinth area|Close snag list for flat 204|Inspect scaffolding before use|Order facade brackets|Update bar bending schedule|Waterproof terrace|Fix lift shaft barricade|Clean drainage chambers|Verify electrical earthing|Cast lintels on ground floor|Install fire hose reels|Grout base plates|Survey boundary levels|Review shop drawings|Plaster north elevation|Commission DG set|Unload and stack rebar|Prepare method statement for lifting|Coordinate duct crossing with beams|Measure block work for billing|Relocate material store|Hang fire doors|Level ground for paving'.split(
    '|'
  );

export const ISSUES: [string, string][] = [
  ['Honeycombing on column C4', 'quality'],
  ['Rebar delivery two days late', 'material'],
  ['Duct clashes with beam on level 3', 'coordination'],
  ['Safety net missing at slab edge', 'safety'],
  ['Tower crane limit switch fault', 'equipment'],
  ['Block work crew short by eight', 'labour'],
  ['Rain stopped slab pour', 'weather'],
  ['Road cutting permit not renewed', 'permit'],
  ['Window schedule differs from drawing', 'design'],
  ['Seepage in basement wall', 'quality'],
  ['Concrete slump above limit', 'technical'],
  ['Tile batch has shade variation', 'material'],
  ['Stair riser height not uniform', 'quality'],
  ['Excavator hydraulic leak', 'equipment'],
  ['Workers without helmets near hoist', 'safety'],
  ['Wrong cable size in panel room', 'technical'],
  ['Neighbour complaint about dust', 'other'],
  ['Curing skipped on level 2', 'quality'],
];

export const TRADES =
  'Mason|Bar Bender|Carpenter|Electrician|Plumber|Painter|Welder|Tile Layer|Scaffolder|Helper|Crane Operator|Plasterer'.split(
    '|'
  );

export const ASSETS: [string, string, string, string, string, number][] = [
  [
    'Hydraulic Excavator 20T',
    'heavy-equipment',
    'Earthmoving',
    'Terrex',
    'diesel',
    5200000,
  ],
  [
    'Backhoe Loader',
    'heavy-equipment',
    'Earthmoving',
    'Terrex',
    'diesel',
    2900000,
  ],
  [
    'Tower Crane 8T',
    'heavy-equipment',
    'Lifting',
    'Liftor',
    'electric',
    9800000,
  ],
  [
    'Mobile Crane 25T',
    'heavy-equipment',
    'Lifting',
    'Liftor',
    'diesel',
    7400000,
  ],
  ['Tipper Truck', 'vehicle', 'Transport', 'Roadex', 'diesel', 3200000],
  ['Site Pickup', 'vehicle', 'Transport', 'Roadex', 'diesel', 980000],
  ['Concrete Mixer 10/7', 'machinery', 'Concrete', 'Mixwell', 'diesel', 185000],
  ['Concrete Pump', 'machinery', 'Concrete', 'Mixwell', 'diesel', 2600000],
  [
    'Needle Vibrator',
    'light-equipment',
    'Concrete',
    'Mixwell',
    'electric',
    18000,
  ],
  [
    'Plate Compactor',
    'light-equipment',
    'Compaction',
    'Compax',
    'petrol',
    72000,
  ],
  [
    'Bar Bending Machine',
    'machinery',
    'Steelwork',
    'Ferrum',
    'electric',
    265000,
  ],
  [
    'Diesel Generator 125 kVA',
    'generator',
    'Power',
    'Voltara',
    'diesel',
    1150000,
  ],
  ['Welding Machine', 'tool', 'Steelwork', 'Ferrum', 'electric', 46000],
  ['Rotary Hammer', 'tool', 'Power Tools', 'Drilon', 'electric', 16500],
  ['Total Station', 'light-equipment', 'Survey', 'Optiva', 'battery', 540000],
  ['Site Laptop', 'computer', 'IT', 'Compuline', 'none', 68000],
  ['Site Office Desk Set', 'furniture', 'Office', 'Woodline', 'none', 24000],
  ['Dewatering Pump', 'machinery', 'Pumps', 'Aquaflow', 'electric', 58000],
];

export const CHECKS: [string, string, string, string][] = [
  [
    'Preparation',
    'Latest approved drawing is on site',
    'Revision matches the register',
    'high',
  ],
  [
    'Preparation',
    'Surface is clean and free of loose material',
    'No dust, oil or debris',
    'medium',
  ],
  [
    'Materials',
    'Material matches the approved sample',
    'Batch and grade recorded',
    'high',
  ],
  [
    'Execution',
    'Dimensions and levels are within limits',
    'Within 5 mm',
    'high',
  ],
  [
    'Execution',
    'Alignment and plumb are checked',
    'Within 3 mm in 3 m',
    'medium',
  ],
  [
    'Execution',
    'Joints and edges are finished as specified',
    'Uniform, no gaps',
    'medium',
  ],
  [
    'Testing',
    'Required tests are done and recorded',
    'Results meet the specification',
    'high',
  ],
  [
    'Safety',
    'Work area is safe and barricaded',
    'Access and edges protected',
    'high',
  ],
];

export const DEFECTS: [string, string, string][] = [
  [
    'Honeycombing at column base',
    'Chip loose concrete and repair with non-shrink grout',
    'MAJOR',
  ],
  [
    'Cover to reinforcement below 25 mm',
    'Fix cover blocks and check again before the pour',
    'CRITICAL',
  ],
  [
    'Hollow sound under floor tiles',
    'Remove and relay the affected tiles',
    'MINOR',
  ],
  ['Plaster out of plumb by 8 mm', 'Hack and redo the affected strip', 'MINOR'],
  [
    'Edge protection missing at slab opening',
    'Install guard rails and toe boards today',
    'CRITICAL',
  ],
  [
    'Seepage at sunken slab',
    'Redo waterproofing and repeat the ponding test',
    'MAJOR',
  ],
  [
    'Conduit crushed below slab rebar',
    'Replace the run and test continuity',
    'MAJOR',
  ],
  [
    'Paint shade differs between walls',
    'Apply another coat from one batch',
    'MINOR',
  ],
];

export const RISKS: [string, string, string][] = [
  [
    'Monsoon delays external works',
    'schedule-planning',
    'Bring forward roof work and keep two float weeks',
  ],
  [
    'Steel price rises above budget',
    'financial-commercial',
    'Lock prices for three months of demand',
  ],
  [
    'Unmarked utilities in excavation area',
    'site-ground-conditions',
    'Scan and trial-pit before digging',
  ],
  [
    'Late approval of facade drawings',
    'design-engineering',
    'Weekly review with the architect',
  ],
  [
    'Fall from height during slab work',
    'health-safety-security',
    'Full edge protection and harness checks',
  ],
  [
    'Skilled mason shortage at festivals',
    'resource-manpower',
    'Agree relief crews with two contractors',
  ],
  [
    'Crane breakdown stops lifting',
    'plant-equipment',
    'Standby hire agreement within 24 hours',
  ],
  [
    'Fire NOC takes longer than planned',
    'statutory-regulatory',
    'Submit early and track each week',
  ],
  [
    'Subcontractor cash flow problems',
    'subcontractor',
    'Pay certified bills within 15 days',
  ],
  [
    'Concrete fails strength test',
    'quality',
    'Trial mixes and cube tests on every pour',
  ],
];

export const TALKS =
  'Working at height|Lifting and rigging|Electrical safety|Heat stress and hydration|Housekeeping|Excavation safety|Use of harness|Fire prevention|Manual handling|Scaffold tags|Hot work permits|Near miss reporting'.split(
    '|'
  );

export const CHAT_LINES =
  'Morning all. Slab pour starts at 9, pump is on the way.|Steel truck has reached the gate.|Can someone confirm the level on grid B?|Level checked, we are within 3 mm.|Two cubes taken from the second truck.|Please share the revised window schedule.|Uploaded it to the project just now.|Rain expected after 3, cover the cement stack.|Scaffold on the north side is tagged and ready.|We need ten more props by tomorrow.|Props added to the indent.|Inspection for level 2 is booked for Thursday.|Snags in flat 204 are closed.|Good work. Close the task when photos are in.|Electrical crew will start conduits after lunch.|Keep the access road clear for the crane.|Cement stock is running low at the store.|Order placed, delivery on Monday.|Client visit moved to Friday at 11.|Toolbox talk at 8 tomorrow: working at height.'.split(
    '|'
  );
