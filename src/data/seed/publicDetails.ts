/**
 * Real public details for listed facilities, found via web research
 * (official sites, DGHS registry, government tender notices, Wikipedia,
 * news). Keyed by facility id from publicFacilities.ts.
 *
 * Only facts found in a source are recorded here; anything missing stays
 * empty. Sources sometimes disagreed (e.g. bed counts) — the official or
 * government figure was preferred. Still UNVERIFIED by the facilities.
 */
import type { Contact } from '@/domain/types';

export interface PublicDetails {
  street?: string;
  area?: string;
  contact?: Contact;
  beds?: number;
  facilities?: string[];
  bedChargePerDay?: number;
  sourceUrls: string[];
}

export const PUBLIC_DETAILS: Record<string, PublicDetails> = {
  'pub-dhaka-medical-college-hospital': {
    street: 'Secretariat Road',
    area: 'Shahbag / Ramna',
    contact: { phone: '02-55165001', website: 'https://dmch.gov.bd/' },
    beds: 2300,
    sourceUrls: [
      'https://dmc.portal.gov.bd/site/page/1cb15259-e127-4705-bb31-116f5dd48052/-',
      'https://en.wikipedia.org/wiki/Dhaka_Medical_College',
    ],
  },
  'pub-chattogram-medical-college-hospital': {
    street: '57 K.B. Fazlul Quader Road',
    area: 'Panchlaish',
    contact: { phone: '+880 241356250', website: 'https://www.cmc.gov.bd' },
    beds: 2200,
    sourceUrls: ['https://www.cmc.gov.bd/About/BasicInformation', 'https://www.thedailystar.net/node/3211406'],
  },
  'pub-rajshahi-medical-college-hospital': {
    street: 'Medical College Road, Laxmipur',
    area: 'Rajpara',
    contact: { phone: '+880 721-760254', website: 'https://rmch.gov.bd' },
    sourceUrls: ['https://www.contacts.rmch.gov.bd/', 'https://en.wikipedia.org/wiki/Rajshahi_Medical_College'],
  },
  'pub-khulna-medical-college-hospital': {
    area: 'Boyra, Sonadanga',
    contact: { phone: '041-762601' },
    beds: 500,
    sourceUrls: [
      'https://www.tbsnews.net/bangladesh/health/beds-doctors-crises-make-services-scarce-kmch-patients-560654',
    ],
  },
  'pub-sher-e-bangla-medical-college-hospital': {
    contact: { phone: '02-478864696', website: 'https://sbmc.edu.bd' },
    beds: 1000,
    sourceUrls: ['https://en.wikipedia.org/wiki/Sher-e-Bangla_Medical_College'],
  },
  'pub-sylhet-mag-osmani-medical-college-hospital': {
    street: 'Medical Road',
    area: 'Kajolshah',
    contact: { phone: '0821-714613', website: 'https://magosmanimedical.com' },
    sourceUrls: [
      'https://magosmanimedical.com/hospital/',
      'https://hrm.dghs.gov.bd/public/facility-registry/facilities/2186/profile',
    ],
  },
  'pub-rangpur-medical-college-hospital': {
    area: 'Dhap',
    contact: { website: 'https://rpmc.edu.bd' },
    beds: 1000,
    facilities: ['ICU'],
    sourceUrls: ['https://en.wikipedia.org/wiki/Rangpur_Medical_College'],
  },
  'pub-mymensingh-medical-college-hospital': {
    street: 'Medical College Road',
    area: 'Charpara',
    contact: { website: 'https://mmch.gov.bd' },
    beds: 1000,
    sourceUrls: ['https://mmc.gov.bd/About/GeneralInformation'],
  },
  'pub-bangladesh-medical-university-hospital-formerly-bsmmu': {
    street: 'Kazi Nazrul Islam Avenue',
    area: 'Shahbag',
    contact: { phone: '+880 2 5516 5760', website: 'https://bmu.ac.bd' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Bangladesh_Medical_University'],
  },
  'pub-national-institute-of-cardiovascular-diseases-nicvd': {
    contact: { website: 'https://www.nicvd.gov.bd' },
    sourceUrls: ['https://en.wikipedia.org/wiki/National_Institute_of_Cardiovascular_Diseases,_Bangladesh'],
  },
  'pub-bangladesh-shishu-hospital-institute': {
    contact: { phone: '+880 2 55050451-60', website: 'https://bshi.gov.bd' },
    beds: 680,
    sourceUrls: ['https://en.wikipedia.org/wiki/Bangladesh_Shishu_Hospital_%26_Institute'],
  },
  // ---- Private & NGO hospitals ----
  'pub-square-hospitals': {
    street: '18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath',
    area: 'Panthapath',
    contact: { phone: '10616', website: 'https://www.squarehospital.com' },
    sourceUrls: ['https://www.squarehospital.com/page/24/about-hospital'],
    facilities: ['ICU', 'Palliative care'],
  },
  'pub-evercare-hospital-dhaka': {
    street: 'Plot 81, Block E, Bashundhara R/A',
    area: 'Bashundhara',
    contact: { phone: '10678', website: 'https://www.evercarebd.com/en/dhaka' },
    sourceUrls: ['https://bracbank.com/page/evercare-hospital-dhaka'],
    facilities: ['Accident & Emergency', 'Cancer Care Centre'],
  },
  'pub-united-hospital': {
    street: 'Plot 15, Road 71',
    area: 'Gulshan 2',
    contact: { phone: '10666', website: 'https://www.uhlbd.com' },
    sourceUrls: [
      'https://www.gov.uk/government/publications/bangladesh-list-of-medical-facilities/bangladesh-doctors-and-medical-facilities',
    ],
  },
  'pub-labaid-specialized-hospital': {
    street: 'House 06, Road 04',
    area: 'Dhanmondi',
    contact: { phone: '10606', website: 'https://labaid.com.bd/en/hospital/labaid-specialized-hospital' },
    sourceUrls: ['https://labaidgroup.com/specialized'],
  },
  'pub-ibn-sina-hospital': {
    street: 'House 68, Road 15/A',
    area: 'Dhanmondi',
    contact: { phone: '09610009630', website: 'https://ibnsinatrust.com' },
    sourceUrls: ['https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=281'],
  },
  'pub-popular-medical-college-hospital': {
    street: 'House 08, Road 02',
    area: 'Dhanmondi',
    contact: { website: 'https://pmch-bd.org' },
    sourceUrls: ['https://eurostaffs.org/company/popular-medical-college-hospital'],
  },
  'pub-green-life-medical-college-hospital': {
    street: '32 Green Road',
    area: 'Dhanmondi',
    contact: { phone: '+88 02 9612345-54', website: 'https://greenlife.edu.bd' },
    sourceUrls: ['https://greenlife.edu.bd/campus-life/green-life-medical-college-hospital/'],
    facilities: ['Ambulance', 'Blood Bank', 'Pharmacy'],
  },
  'pub-anwer-khan-modern-medical-college-hospital': {
    street: 'House 17 & 17/1, Road 8',
    area: 'Dhanmondi',
    contact: { phone: '+880 2 9670295', website: 'https://akmmc.edu.bd' },
    sourceUrls: ['https://akmmc.edu.bd/hospital/'],
  },
  'pub-bangladesh-specialized-hospital': {
    street: '21 Shyamoli, Mirpur Road',
    area: 'Shyamoli',
    contact: { phone: '10633', website: 'https://bdspecializedhospital.com' },
    sourceUrls: ['https://bdspecializedhospital.com/about/about-bshl'],
  },
  'pub-universal-medical-college-hospital': {
    street: '74G/75 Peacock Square, New Airport Road',
    area: 'Mohakhali',
    contact: { website: 'https://umc-bd.com' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Universal_Medical_College_and_Hospital,_Dhaka'],
  },
  'pub-enam-medical-college-hospital': {
    street: '9/3 Parboti Nagar, Thana Road',
    area: 'Savar',
    contact: { phone: '02-7743779' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Enam_Medical_College_and_Hospital'],
  },
  'pub-tairunnessa-memorial-medical-college-hospital': {
    street: 'Dhaka-Mymensingh Highway, near Board Bazar',
    area: 'Konia',
    contact: { website: 'https://tmmch.com' },
    sourceUrls: ['https://tmmch.com'],
  },
  'pub-evercare-hospital-chattogram': {
    street: 'Plot H1, Ananna R/A, Oxygen-Kuwaish Road',
    area: 'Ananna R/A',
    contact: { phone: '10663', website: 'https://www.evercarebd.com/chattogram/' },
    sourceUrls: ['https://www.evercarebd.com/chattogram/specialities/accident-emergency/'],
    facilities: ['Accident & Emergency', 'CCU', 'Dialysis', 'Cancer Care Centre', 'Ambulance'],
  },
  'pub-park-view-hospital': {
    street: '94/103 Katalganj Road',
    area: 'Panchlaish',
    contact: { phone: '09610818888', website: 'https://parkview.com.bd' },
    sourceUrls: ['https://www.myhospitalnow.com/hospitals/parkview-hospital-ltd.'],
  },
  'pub-max-hospital-diagnostic': {
    street: '35/36 Mehedibag Road',
    area: 'Chawkbazar',
    contact: { phone: '031-622514' },
    sourceUrls: ['https://www.myhospitalnow.com/hospitals/max-hospital-chittagong'],
  },
  'pub-imperial-hospital': {
    street: '2158/A Zakir Hossain Road',
    area: 'Pahartali',
    contact: { phone: '09612-247247', website: 'https://ihlbd.org' },
    sourceUrls: ['https://www.bracbank.com/page/apollo-imperial-hospitals-chattogram'],
    facilities: ['Ambulance'],
  },
  'pub-eastern-medical-college-hospital': {
    street: 'Dhaka-Chittagong Highway',
    area: 'Kabila, Burichang',
    contact: { phone: '+88 01842014800', website: 'https://www.emccomilla.com' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Eastern_Medical_College'],
  },
  'pub-jalalabad-ragib-rabeya-medical-college-hospital': {
    street: 'Ragib-Rabeya Medical College Road',
    area: 'Pathantula',
    contact: { phone: '(0821) 7190906', website: 'https://jrrmc.edu.bd' },
    sourceUrls: ['https://jrrmc.edu.bd/College/About_brief'],
  },
  'pub-north-east-medical-college-hospital': {
    street: 'Gohorpur Road',
    area: 'South Surma',
    contact: { phone: '+88 0821 728587', website: 'https://www.nemc.edu.bd' },
    sourceUrls: ['https://en.wikipedia.org/wiki/North_East_Medical_College'],
  },
  'pub-mount-adora-hospital': {
    street: 'Nehari Para 01, Sylhet-Sunamganj Road',
    area: 'Akhalia',
    contact: { phone: '09610848484', website: 'https://mountadora.com' },
    sourceUrls: ['https://mountadora.com/orthopedics/'],
  },
  'pub-islami-bank-medical-college-hospital': {
    street: 'Airport Road, Nawdapara',
    area: 'Sopura',
    contact: { phone: '(0721) 862240', website: 'https://ibmcr.edu.bd' },
    sourceUrls: ['https://ibmcr.edu.bd/?p=8'],
  },
  'pub-gazi-medical-college-hospital': {
    street: 'A 19-21 Majid Sarani',
    area: 'Sonadanga',
    contact: { phone: '+88 01404 100100', website: 'https://gmc.edu.bd' },
    sourceUrls: ['https://gmc.edu.bd/history'],
  },
  'pub-khulna-city-medical-college-hospital': {
    street: '25-26 KDA Avenue',
    area: 'KDA Avenue',
    contact: { website: 'https://kcmch.com.bd' },
    sourceUrls: ['https://www.wikipedia.org/wiki/Khulna_City_Medical_College_Hospital'],
  },
  'pub-prime-medical-college-hospital': {
    street: 'Pirjabad, Badargonj Road',
    area: 'Pirjabad',
    contact: { phone: '+880-1877-749888', website: 'https://pmcbd.org' },
    sourceUrls: ['https://pmcbd.org/web/?p=4384'],
  },
  'pub-community-based-medical-college-hospital': {
    street: 'Winnerpar, Mymensingh-Dhaka Highway',
    area: 'Winnerpar',
    contact: { website: 'https://cbmcb.org' },
    sourceUrls: ['https://cbmcb.org/about/collegeprofile'],
  },
  'pub-rahat-anwar-hospital': {
    street: 'Band Road',
    area: 'Chandmari',
    contact: { phone: '+8801711993953' },
    sourceUrls: ['https://www.metlife.com.bd/content/dam/metlifecom/bd/PDFs/life-cards/ppo.pdf'],
  },
  'pub-kumudini-hospital': {
    street: 'Kumudini Hospital Road',
    area: 'Mirzapur',
    contact: { phone: '880-2-9842778', website: 'https://kumudini.org.bd' },
    sourceUrls: ['https://kumudini.org.bd'],
  },
  'pub-birdem-general-hospital': {
    street: '122 Kazi Nazrul Islam Avenue',
    area: 'Shahbag',
    contact: { phone: '+88 02 41060501-24' },
    sourceUrls: ['https://en.wikipedia.org/wiki/BIRDEM'],
  },
  'pub-holy-family-red-crescent-medical-college-hospital': {
    street: '1 Eskaton Garden Road',
    area: 'Eskaton',
    contact: { website: 'https://hfrcmc.edu.bd' },
    sourceUrls: ['https://mail.hfrcmc.edu.bd/content.php?f=Hospital'],
  },
  'pub-ad-din-women-s-medical-college-hospital': {
    street: '2 Bara Moghbazar',
    area: 'Moghbazar',
    contact: { website: 'https://awmch.addinhospital.org' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Ad-din_Women%27s_Medical_College'],
  },
  'pub-ahsania-mission-cancer-general-hospital': {
    street: 'Plot 03, Embankment Drive Way, Sector 10',
    area: 'Uttara',
    contact: { phone: '01531291810', website: 'https://www.amcghbd.org' },
    sourceUrls: ['https://sasthyaseba.com/hospitals/ahsania-mission-cancer-and-general-hospital-uttara'],
  },
  'pub-icddr-b-dhaka-hospital': {
    street: '68 Shaheed Tajuddin Ahmed Sarani',
    area: 'Mohakhali',
    contact: { phone: '+880 2 222277001-10', website: 'https://www.icddrb.org' },
    sourceUrls: ['https://www.icddrb.org/contact-us'],
    facilities: ['Endoscopy', 'Travellers’ clinic'],
  },
  'pub-centre-for-the-rehabilitation-of-the-paralysed-crp': {
    street: 'CRP Road, CRP-Chapain',
    area: 'Savar',
    contact: { phone: '+880 2 7745464-5', website: 'https://crp-bangladesh.org' },
    sourceUrls: ['https://en.wikipedia.org/wiki/Centre_for_the_Rehabilitation_of_the_Paralysed'],
    facilities: ['Rehabilitation'],
  },
  'pub-tmss-medical-college-rafatullah-community-hospital': {
    street: 'Rangpur Road',
    area: 'Thengamara',
    contact: { phone: '+8801711436508', website: 'https://tmss-bd.org' },
    sourceUrls: ['https://tmss-bd.org/?p=5909'],
    facilities: ['Cardiac care', 'Bone marrow transplant'],
  },
};
