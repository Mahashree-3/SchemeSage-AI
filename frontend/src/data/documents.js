/**
 * documents.js - Metadata for the 11 official Tamil Nadu PDFs (772 pages across 8 departments)
 * stored in backend/data/ and indexed by SchemeSage AI.
 */

export const DEPARTMENTS = [
  {
    id: 'adtw',
    name: 'Adi Dravidar & Tribal Welfare',
    shortName: 'Adi Dravidar Welfare',
    description: 'Scholarships, free hostels, housing support, and community welfare schemes.',
    docCount: 3,
    years: '2022–25',
    sampleQuestion: 'What schemes are available for Adi Dravidar students?',
  },
  {
    id: 'energy',
    name: 'Energy Department',
    shortName: 'Energy',
    description: 'Electricity connections, agricultural free power, billing, and solar initiatives.',
    docCount: 1,
    years: '2020–21',
    sampleQuestion: 'What are the services of the Energy Department?',
  },
  {
    id: 'spi',
    name: 'Special Programme Implementation',
    shortName: 'Special Programmes',
    description: 'Naan Mudhalvan, Chief Minister’s Breakfast Scheme, and flagship state missions.',
    docCount: 1,
    years: '2024–25',
    sampleQuestion: 'What programmes are covered by Special Programme Implementation?',
  },
  {
    id: 'finance',
    name: 'Finance Department',
    shortName: 'Finance',
    description: 'Treasury services, pension administration, small savings, and budget charters.',
    docCount: 1,
    years: '2021–22',
    sampleQuestion: 'What citizen services are offered by the Finance Department?',
  },
  {
    id: 'hfw',
    name: 'Health & Family Welfare',
    shortName: 'Health & Welfare',
    description: 'Public hospitals, maternal care, immunization, and health insurance schemes.',
    docCount: 1,
    years: '2019–20',
    sampleQuestion: 'What public healthcare services are in the Health Citizen Charter?',
  },
  {
    id: 'highways',
    name: 'Highways & Minor Ports',
    shortName: 'Highways & Ports',
    description: 'State road maintenance, bridge works, road safety, and minor port services.',
    docCount: 2,
    years: '2019–21',
    sampleQuestion: 'What services are provided by the Highways and Minor Ports Department?',
  },
  {
    id: 'public',
    name: 'Public Department',
    shortName: 'Public Dept',
    description: 'Protocol, freedom fighters’ pension, NRI welfare, and administrative services.',
    docCount: 1,
    years: '2024–25',
    sampleQuestion: 'What welfare initiatives are covered in the Public Department Policy Note?',
  },
  {
    id: 'schedu',
    name: 'School Education Department',
    shortName: 'School Education',
    description: 'Government school admissions, free textbooks, uniforms, and student welfare.',
    docCount: 1,
    years: '2019',
    sampleQuestion: 'What student services are listed in the School Education Citizen Charter?',
  },
]

export const STATS_SUMMARY = {
  documents: 11,
  departments: 8,
  languages: 2,
  pagesIndexed: 772,
}

export const OFFICIAL_DOCUMENTS = [
  {
    id: 'adtw-2024-25',
    departmentId: 'adtw',
    department: 'Adi Dravidar & Tribal Welfare Department',
    documentType: 'Citizen Charter',
    year: '2024–25',
    fileName: 'adtw_e_cc_2024_25.pdf',
    summary:
      'Latest Citizen Charter detailing scholarships, hostels, skill training, and welfare services for Adi Dravidar and Scheduled Tribe communities.',
    sampleQuestion: 'What schemes are available for Adi Dravidar students?',
  },
  {
    id: 'adtw-2023-24',
    departmentId: 'adtw',
    department: 'Adi Dravidar & Tribal Welfare Department',
    documentType: 'Citizen Charter',
    year: '2023–24',
    fileName: 'adtw_e_cc_2023_24.pdf',
    summary:
      'Citizen Charter outlining educational assistance, residential schools, housing support, and grievance redressal timelines.',
    sampleQuestion: 'What hostel facilities are provided by Adi Dravidar Welfare?',
  },
  {
    id: 'adtw-2022-23',
    departmentId: 'adtw',
    department: 'Adi Dravidar & Tribal Welfare Department',
    documentType: 'Citizen Charter',
    year: '2022–23',
    fileName: 'adtw_e_cc_2022_23.pdf',
    summary:
      'Service standards, eligibility criteria, and district-level implementation guidelines for Adi Dravidar and Tribal Welfare schemes.',
    sampleQuestion: 'How do citizens apply for Adi Dravidar welfare schemes?',
  },
  {
    id: 'spi-2024-25',
    departmentId: 'spi',
    department: 'Special Programme Implementation Department',
    documentType: 'Policy Note',
    year: '2024–25',
    fileName: 'spi_e_pn_2024_25.pdf',
    summary:
      'Annual Policy Note covering flagship Tamil Nadu programmes, youth skill missions, and inter-departmental monitoring.',
    sampleQuestion: 'What programmes are covered by Special Programme Implementation?',
  },
  {
    id: 'public-2024-25',
    departmentId: 'public',
    department: 'Public Department',
    documentType: 'Policy Note',
    year: '2024–25',
    fileName: 'public_e_pn_2024_25.pdf',
    summary:
      'Policy Note detailing citizen services, NRI Tamil welfare, freedom fighter pensions, and state administrative functions.',
    sampleQuestion: 'What welfare initiatives are covered in the Public Department Policy Note?',
  },
  {
    id: 'fin-2021-22',
    departmentId: 'finance',
    department: 'Finance Department',
    documentType: 'Citizen Charter',
    year: '2021–22',
    fileName: 'fin_e_cc_2021_22.pdf',
    summary:
      'Citizen’s Charter covering treasury services, pension disbursement, small savings schemes, and public financial transparency.',
    sampleQuestion: 'What citizen services are offered by the Finance Department?',
  },
  {
    id: 'energy-2020-21',
    departmentId: 'energy',
    department: 'Energy Department',
    documentType: 'Citizen Charter',
    year: '2020–21',
    fileName: 'energy_e_cc_2020_21.pdf',
    summary:
      'Official service standards for electricity connections, tariff categories, agricultural power supply, and consumer grievance handling.',
    sampleQuestion: 'What are the services of the Energy Department?',
  },
  {
    id: 'hw-2020-21',
    departmentId: 'highways',
    department: 'Highways & Minor Ports Department',
    documentType: 'Citizen Charter',
    year: '2020–21',
    fileName: 'hw_e_cc_2020_21.pdf',
    summary:
      'Updated Citizen’s Charter for state highway projects, road safety standards, bridge construction, and minor port operations.',
    sampleQuestion: 'What services are provided by the Highways and Minor Ports Department?',
  },
  {
    id: 'hw-2019-20',
    departmentId: 'highways',
    department: 'Highways & Minor Ports Department',
    documentType: 'Citizen Charter',
    year: '2019–20',
    fileName: 'hw_e_cc_2019_20.pdf',
    summary:
      'Citizen’s Charter outlining timelines for road permissions, maintenance complaints, and port infrastructure services.',
    sampleQuestion: 'How does Highways Department handle road maintenance requests?',
  },
  {
    id: 'hfw-2019-20',
    departmentId: 'hfw',
    department: 'Health & Family Welfare Department',
    documentType: 'Citizen Charter',
    year: '2019–20',
    fileName: 'hfw_e_cc_2019_20.pdf',
    summary:
      'Comprehensive Citizens’ Charter detailing government hospital services, emergency care, maternal health, and public health programmes.',
    sampleQuestion: 'What public healthcare services are in the Health Citizen Charter?',
  },
  {
    id: 'schedu-2019',
    departmentId: 'schedu',
    department: 'School Education Department',
    documentType: 'Citizen Charter',
    year: '2019',
    fileName: 'schedu_e_cc_2019.pdf',
    summary:
      'Citizen Charter covering school admissions, free textbooks, uniforms, scholarships, and public examination services.',
    sampleQuestion: 'What student services are listed in the School Education Citizen Charter?',
  },
]
