module.exports = {
  patient:{name:'Nazib Mahmud',email:'patient@careflow.ai',role:'patient',profile:{bloodGroup:'O+',age:24,height:'170 cm',weight:'68 kg',location:'Rajshahi, Bangladesh',phone:'+880 1700-000000',sleepScore:78,steps:8560,heartRate:72}},
  provider:{name:'CareFlow Demo Provider',email:'provider@careflow.ai',role:'provider',profile:{hospital:'CareFlow Medical Center',location:'Rajshahi'}},
  doctors:[
    {id:1,name:'Dr. Ananya Rao',specialty:'General Medicine',title:'Associate Professor',hospital:'CareFlow Medical Center',chamber:'OPD Room 205',location:'Rajshahi',rating:4.9,reviews:320,experience:12,fee:800,available:'Today 5:00 PM – 9:00 PM',bio:'General medicine physician focused on adult primary care, infections and chronic disease follow-up.'},
    {id:2,name:'Dr. Vikram Mehta',specialty:'Neurology',title:'Professor & Department Head',hospital:'Central Neuro Clinic',chamber:'Chamber 3B',location:'Rajshahi',rating:4.8,reviews:245,experience:16,fee:1200,available:'Today 6:00 PM – 9:30 PM',bio:'Neurologist with experience in headache, migraine, seizure and neuro-rehabilitation.'},
    {id:3,name:'Dr. Sneha Iyer',specialty:'Cardiology',title:'Assistant Professor',hospital:'Metro Heart Hospital',chamber:'Cardiac OPD 4',location:'Rajshahi',rating:4.7,reviews:180,experience:10,fee:1100,available:'Tomorrow 4:30 PM – 8:30 PM',bio:'Cardiology specialist for outpatient cardiac assessment and preventive care.'},
    {id:4,name:'Dr. Farzana Islam',specialty:'Dermatology',title:'Consultant',hospital:'CityCare Hospital',chamber:'Skin Unit 2',location:'Rajshahi',rating:4.8,reviews:210,experience:8,fee:900,available:'Today 4:00 PM – 7:00 PM',bio:'Dermatology consultant for skin, hair and allergy-related conditions.'},
    {id:5,name:'Dr. Abdullah Khan',specialty:'Gastroenterology',title:'Associate Professor',hospital:'CareFlow Medical Center',chamber:'GI Unit 1',location:'Rajshahi',rating:4.7,reviews:185,experience:10,fee:1000,available:'Tomorrow 5:30 PM – 9:00 PM',bio:'Gastroenterologist focused on digestive, liver and bowel disorders.'},
    {id:6,name:'Dr. Samia Mostari',specialty:'Pulmonology',title:'Assistant Professor',hospital:'GreenLife Hospital',chamber:'Respiratory Unit 5',location:'Rajshahi',rating:4.6,reviews:150,experience:7,fee:950,available:'Today 5:30 PM – 8:30 PM',bio:'Respiratory medicine specialist for asthma, chronic cough and breathing disorders.'},
    {id:7,name:'Dr. Rhea Kapoor',specialty:'Orthopedics',title:'Consultant',hospital:'OrthoPlus Clinic',chamber:'Room 104',location:'Rajshahi',rating:4.7,reviews:140,experience:9,fee:900,available:'Tomorrow 3:00 PM – 7:00 PM',bio:'Orthopedic consultant for musculoskeletal injuries and joint pain.'},
    {id:8,name:'Dr. Nusrat Jahan',specialty:'Gynecology',title:'Professor',hospital:'WomenCare Hospital',chamber:'Women Health Unit',location:'Rajshahi',rating:4.9,reviews:280,experience:15,fee:1200,available:'Today 6:30 PM – 9:30 PM',bio:'Women health and gynecology specialist.'},
    {id:9,name:'Dr. Tania Ahmed',specialty:'ENT',title:'Assistant Professor',hospital:'CityCare Hospital',chamber:'ENT OPD 2',location:'Rajshahi',rating:4.7,reviews:130,experience:8,fee:850,available:'Tomorrow 5:00 PM – 8:00 PM',bio:'ENT specialist for ear, nose, throat and sinus problems.'},
    {id:10,name:'Dr. Mahmud Hasan',specialty:'Pediatrics',title:'Professor',hospital:'ChildCare Hospital',chamber:'Pediatric OPD',location:'Rajshahi',rating:4.8,reviews:260,experience:17,fee:1000,available:'Today 4:30 PM – 8:00 PM',bio:'Pediatric specialist for childhood illness, growth and vaccination.'}
  ],
  labs:[
    {id:1,name:'CareFlow Diagnostics',rating:4.8,distance:0.8,location:'Rajshahi',homeCollection:true},
    {id:2,name:'MediLab Plus',rating:4.6,distance:1.5,location:'Rajshahi',homeCollection:true},
    {id:3,name:'HealthFirst Lab',rating:4.7,distance:2.1,location:'Rajshahi',homeCollection:false},
    {id:4,name:'City Diagnostics',rating:4.5,distance:2.8,location:'Rajshahi',homeCollection:true}
  ],
  labOffers:[
    ['Complete Blood Count (CBC)',1,400,12,3,1,3],['Complete Blood Count (CBC)',2,450,18,2,1,3],['Complete Blood Count (CBC)',3,420,9,2,1,3],['Complete Blood Count (CBC)',4,480,22,3,1,3],
    ['Dengue NS1 Antigen',1,850,16,2,2,4],['Dengue NS1 Antigen',2,780,14,2,2,4],['Dengue NS1 Antigen',3,900,11,2,2,4],['Dengue NS1 Antigen',4,820,20,3,2,4],
    ['Liver Function Test (LFT)',1,700,19,2,2,3],['Liver Function Test (LFT)',2,650,21,2,2,3],['Liver Function Test (LFT)',3,750,14,2,2,3],['Liver Function Test (LFT)',4,680,17,2,2,3],
    ['Thyroid Profile (T3, T4, TSH)',1,1200,24,2,3,3],['Thyroid Profile (T3, T4, TSH)',2,1100,18,2,3,3],['Thyroid Profile (T3, T4, TSH)',3,1250,16,2,3,3],['Thyroid Profile (T3, T4, TSH)',4,1150,20,2,3,3],
    ['Vitamin D (25-OH)',1,1450,10,2,4,2],['Vitamin D (25-OH)',2,1550,13,2,4,2],['Vitamin D (25-OH)',3,1500,8,2,4,2],['Vitamin D (25-OH)',4,1600,15,2,4,2]
  ],
  reports:[
    {type:'Complete Blood Count (CBC)',date:'2026-08-15',status:'Completed',summary:'CBC values are mostly within the provided reference range.',values:{Hemoglobin:{value:13.6,unit:'g/dL',range:'13.0–17.0'},WBC:{value:6.4,unit:'10³/µL',range:'4.0–11.0'},Platelets:{value:250,unit:'10³/µL',range:'150–450'}}},
    {type:'Vitamin D (25-OH)',date:'2026-08-12',status:'Completed',summary:'Vitamin D is below the lab reference range and should be discussed with a clinician.',values:{VitaminD:{value:28,unit:'ng/mL',range:'30–100'}}},
    {type:'Liver Function Test (LFT)',date:'2026-08-10',status:'Completed',summary:'No major abnormal flag recorded in this demo report.',values:{ALT:{value:28,unit:'U/L',range:'7–56'},AST:{value:24,unit:'U/L',range:'10–40'}}}
  ],
  payments:[
    {category:'Consultation',amount:800,status:'Paid',date:'2026-08-10'},
    {category:'Lab Test',amount:400,status:'Paid',date:'2026-08-15'},
    {category:'Lab Test',amount:1450,status:'Due',date:'2026-08-12'}
  ],
  carePlan:[
    {title:'Hydration',goal:'2 L water',progress:70,status:'Active'},
    {title:'Daily walking',goal:'8,000 steps',progress:82,status:'Active'},
    {title:'Sleep routine',goal:'7 hours',progress:78,status:'Active'}
  ],
  healthRecords:[
    {kind:'Symptom',title:'Fever + headache',details:'Reported mild fever, headache and fatigue.',date:'2026-08-16'},
    {kind:'Appointment',title:'General Medicine consultation',details:'Booked with Dr. Ananya Rao.',date:'2026-08-18'},
    {kind:'Report',title:'CBC completed',details:'CBC report uploaded and reviewed.',date:'2026-08-15'}
  ]
};
