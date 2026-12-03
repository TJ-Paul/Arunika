/**
 * UI text for the "Find Nearby" map page, the address search box and the
 * "Service Availability" page. Keys are prefixed "nearby." so modules never clash.
 * The Bangla object is typed against the English keys, so a missing
 * translation is a type error.
 */
export const nearbyEn = {
  // ---- Find Nearby: header and tabs ----
  'nearby.title': 'Find Nearby',
  'nearby.subtitle': 'Hospitals and diagnostic centres near you, or near someone else',
  'nearby.copyLink': 'Copy link',
  'nearby.linkCopied': '✓ Link copied',
  'nearby.tabMe': '📍 Near me',
  'nearby.tabPlace': '★ Near another place',

  // ---- "Near me": geolocation ----
  'nearby.locating': 'Locating…',
  'nearby.updateLocation': '↻ Update my location',
  'nearby.useLocation': '📍 Use my location',
  'nearby.locationDenied': 'Location permission was denied. Allow it in your browser, or use “Near another place”.',
  'nearby.locationUnavailable': 'Your location isn’t available right now.',

  // ---- "Near another place" ----
  'nearby.placeIntro':
    'Looking for care for someone else, e.g. a relative in another city? Choose their district, then search their area or tap the map where they are.',
  'nearby.selectDistrict': 'Select district',
  'nearby.searchingAround': 'Searching around:',
  'nearby.useDistrictCentre': 'use district centre instead',
  'nearby.chosenPoint': 'Chosen point',
  'nearby.districtCentre': '{district} (district centre)',
  'nearby.pointOnMap': 'Point chosen on map',

  // ---- Filters ----
  'nearby.show': 'Show',
  'nearby.everything': 'Everything',
  'nearby.hospitalsOnly': 'Hospitals only',
  'nearby.diagnosticsOnly': 'Diagnostic centres only',
  'nearby.department': 'Department',
  'nearby.distance': 'Distance',
  'nearby.withinKm': 'Within {n} km',
  'nearby.emergencyOnly': 'Emergency only',

  // ---- Map legend ----
  'nearby.legendYou': 'You',
  'nearby.legendChosen': 'Chosen place (tap the map to move it)',
  'nearby.legendNearest': '📍{from}–{to} nearest',
  'nearby.legendEmergency': 'Hospital with emergency',
  'nearby.legendHospital': 'Hospital',
  'nearby.legendDiagnostic': 'Diagnostic centre',
  'nearby.legendSample': 'Sample data',
  'nearby.legendApprox': 'dashed = approximate position',

  // ---- Map popups ----
  'nearby.exactUnknown': 'Exact location unknown',
  'nearby.away': '{distance} away',
  'nearby.details': 'Details',
  'nearby.directions': 'Directions',

  // ---- Results ----
  'nearby.emptyMe': 'Allow location access to see what’s near you.',
  'nearby.emptyPlace': 'Choose a district, search an area, or tap the map to pick a place.',
  'nearby.noneFound': 'Nothing found nearby with these filters. Try a larger distance.',
  'nearby.colPlace': 'Place',
  'nearby.colDistanceYou': 'Distance from you',
  'nearby.colDistanceStar': 'Distance from ★',
  'nearby.kindHospital': 'Hospital',
  'nearby.kindHospitalEmergency': 'Hospital · emergency',
  'nearby.kindDiagnostic': 'Diagnostic centre',
  'nearby.rowExactUnknown': ' · exact location unknown',
  'nearby.somewhereIn': 'Somewhere in {district}',
  'nearby.directionsLink': 'Directions ↗',
  'nearby.footnote': 'Distances are straight-line. Directions open in Google Maps. Address search uses OpenStreetMap.',
  'nearby.footnotePlace':
    'Distances are straight-line. Directions open in Google Maps, starting from the chosen place. Address search uses OpenStreetMap.',

  // ---- Distance units ----
  'nearby.unitKm': '{n} km',
  'nearby.unitM': '{n} m',

  // ---- Address search box ----
  'nearby.areaIn': 'Area or address in {district}',
  'nearby.area': 'Area or address',
  'nearby.areaPlaceholder': 'e.g. Agrabad, GEC Circle, Halishahar',
  'nearby.searching': 'Searching…',
  'nearby.searchFailed': 'Search failed.',
  'nearby.noMatch': 'No match found. Try a nearby landmark, or tap the map.',

  // ---- Service Availability ----
  'nearby.avTitle': 'Service Availability',
  'nearby.avSubtitle': 'Find which hospitals, doctors and labs can serve you right now',
  'nearby.avBySpecialty': 'By specialty',
  'nearby.avByTest': 'By diagnostic test',
  'nearby.avSpecialty': 'Specialty',
  'nearby.avChooseSpecialty': 'Choose a specialty',
  'nearby.avTest': 'Test',
  'nearby.avChooseTest': 'Choose a test',
  'nearby.avEmptySpecialty': 'Choose a specialty to see availability.',
  'nearby.avEmptyTest': 'Choose a test to see where it is offered.',
  'nearby.avHospitalsHeading': 'Hospitals with this department',
  'nearby.avNoHospitals': 'No hospitals found.',
  'nearby.avDoctorsHeading': 'Doctors — next open slot',
  'nearby.avNoDoctors': 'No doctors found.',
  'nearby.avFullyBooked': 'Fully booked',
  'nearby.avBook': 'Book',
  'nearby.avNoCentre': 'No centre offers this test in the selected area.',
  'nearby.avColCentre': 'Centre',
  'nearby.avColPrice': 'Price',
  'nearby.avColReport': 'Report time',
  'nearby.avColStatus': 'Status',
} as const;

export const nearbyBn: Record<keyof typeof nearbyEn, string> = {
  // ---- Find Nearby: header and tabs ----
  'nearby.title': 'কাছাকাছি খুঁজুন',
  'nearby.subtitle': 'আপনার বা অন্য কারও কাছাকাছি হাসপাতাল ও ডায়াগনস্টিক সেন্টার',
  'nearby.copyLink': 'লিংক কপি করুন',
  'nearby.linkCopied': '✓ লিংক কপি হয়েছে',
  'nearby.tabMe': '📍 আমার কাছে',
  'nearby.tabPlace': '★ অন্য জায়গার কাছে',

  // ---- "Near me": geolocation ----
  'nearby.locating': 'অবস্থান খোঁজা হচ্ছে…',
  'nearby.updateLocation': '↻ আমার অবস্থান আপডেট করুন',
  'nearby.useLocation': '📍 আমার অবস্থান ব্যবহার করুন',
  'nearby.locationDenied':
    'অবস্থান জানার অনুমতি দেওয়া হয়নি। ব্রাউজারে অনুমতি দিন, অথবা “অন্য জায়গার কাছে” ব্যবহার করুন।',
  'nearby.locationUnavailable': 'এই মুহূর্তে আপনার অবস্থান পাওয়া যাচ্ছে না।',

  // ---- "Near another place" ----
  'nearby.placeIntro':
    'অন্য কারও জন্য চিকিৎসা খুঁজছেন, যেমন অন্য শহরে থাকা কোনো আত্মীয়? তাঁর জেলা বেছে নিন, তারপর এলাকা খুঁজুন বা ম্যাপে তাঁর জায়গায় ট্যাপ করুন।',
  'nearby.selectDistrict': 'জেলা বেছে নিন',
  'nearby.searchingAround': 'যে জায়গার আশপাশে খোঁজা হচ্ছে:',
  'nearby.useDistrictCentre': 'এর বদলে জেলা সদর ব্যবহার করুন',
  'nearby.chosenPoint': 'বেছে নেওয়া জায়গা',
  'nearby.districtCentre': '{district} (জেলা সদর)',
  'nearby.pointOnMap': 'ম্যাপে বেছে নেওয়া জায়গা',

  // ---- Filters ----
  'nearby.show': 'দেখান',
  'nearby.everything': 'সব',
  'nearby.hospitalsOnly': 'শুধু হাসপাতাল',
  'nearby.diagnosticsOnly': 'শুধু ডায়াগনস্টিক সেন্টার',
  'nearby.department': 'ডিপার্টমেন্ট',
  'nearby.distance': 'দূরত্ব',
  'nearby.withinKm': '{n} কিমির মধ্যে',
  'nearby.emergencyOnly': 'শুধু জরুরি বিভাগ আছে',

  // ---- Map legend ----
  'nearby.legendYou': 'আপনি',
  'nearby.legendChosen': 'বেছে নেওয়া জায়গা (সরাতে ম্যাপে ট্যাপ করুন)',
  'nearby.legendNearest': '📍{from}–{to} সবচেয়ে কাছে',
  'nearby.legendEmergency': 'জরুরি বিভাগসহ হাসপাতাল',
  'nearby.legendHospital': 'হাসপাতাল',
  'nearby.legendDiagnostic': 'ডায়াগনস্টিক সেন্টার',
  'nearby.legendSample': 'নমুনা তথ্য',
  'nearby.legendApprox': 'ড্যাশ দাগ = আনুমানিক অবস্থান',

  // ---- Map popups ----
  'nearby.exactUnknown': 'সঠিক অবস্থান জানা নেই',
  'nearby.away': '{distance} দূরে',
  'nearby.details': 'বিস্তারিত',
  'nearby.directions': 'পথনির্দেশ',

  // ---- Results ----
  'nearby.emptyMe': 'আপনার কাছে কী আছে দেখতে অবস্থান জানার অনুমতি দিন।',
  'nearby.emptyPlace': 'জায়গা বাছতে একটি জেলা বেছে নিন, এলাকা খুঁজুন, বা ম্যাপে ট্যাপ করুন।',
  'nearby.noneFound': 'এই ফিল্টারে কাছাকাছি কিছু পাওয়া যায়নি। দূরত্ব বাড়িয়ে দেখুন।',
  'nearby.colPlace': 'জায়গা',
  'nearby.colDistanceYou': 'আপনার থেকে দূরত্ব',
  'nearby.colDistanceStar': '★ থেকে দূরত্ব',
  'nearby.kindHospital': 'হাসপাতাল',
  'nearby.kindHospitalEmergency': 'হাসপাতাল · জরুরি বিভাগ',
  'nearby.kindDiagnostic': 'ডায়াগনস্টিক সেন্টার',
  'nearby.rowExactUnknown': ' · সঠিক অবস্থান জানা নেই',
  'nearby.somewhereIn': '{district}-এর কোথাও',
  'nearby.directionsLink': 'পথনির্দেশ ↗',
  'nearby.footnote': 'দূরত্ব সোজা লাইনে মাপা। পথনির্দেশ Google Maps-এ খোলে। ঠিকানা খোঁজা হয় OpenStreetMap দিয়ে।',
  'nearby.footnotePlace':
    'দূরত্ব সোজা লাইনে মাপা। পথনির্দেশ Google Maps-এ খোলে, বেছে নেওয়া জায়গা থেকে শুরু করে। ঠিকানা খোঁজা হয় OpenStreetMap দিয়ে।',

  // ---- Distance units ----
  'nearby.unitKm': '{n} কিমি',
  'nearby.unitM': '{n} মিটার',

  // ---- Address search box ----
  'nearby.areaIn': '{district}-এ এলাকা বা ঠিকানা',
  'nearby.area': 'এলাকা বা ঠিকানা',
  'nearby.areaPlaceholder': 'যেমন আগ্রাবাদ, জিইসি মোড়, হালিশহর',
  'nearby.searching': 'খোঁজা হচ্ছে…',
  'nearby.searchFailed': 'খোঁজা যায়নি।',
  'nearby.noMatch': 'কিছু মেলেনি। কাছের কোনো পরিচিত জায়গার নাম লিখুন, অথবা ম্যাপে ট্যাপ করুন।',

  // ---- Service Availability ----
  'nearby.avTitle': 'সেবা পাওয়া যায় কোথায়',
  'nearby.avSubtitle': 'এখনই কোন হাসপাতাল, ডাক্তার ও ল্যাব আপনাকে সেবা দিতে পারে, দেখুন',
  'nearby.avBySpecialty': 'ডিপার্টমেন্ট অনুযায়ী',
  'nearby.avByTest': 'ডায়াগনস্টিক পরীক্ষা অনুযায়ী',
  'nearby.avSpecialty': 'ডিপার্টমেন্ট',
  'nearby.avChooseSpecialty': 'একটি ডিপার্টমেন্ট বেছে নিন',
  'nearby.avTest': 'পরীক্ষা',
  'nearby.avChooseTest': 'একটি পরীক্ষা বেছে নিন',
  'nearby.avEmptySpecialty': 'কোথায় পাওয়া যায় দেখতে একটি ডিপার্টমেন্ট বেছে নিন।',
  'nearby.avEmptyTest': 'কোথায় করানো যায় দেখতে একটি পরীক্ষা বেছে নিন।',
  'nearby.avHospitalsHeading': 'যেসব হাসপাতালে এই ডিপার্টমেন্ট আছে',
  'nearby.avNoHospitals': 'কোনো হাসপাতাল পাওয়া যায়নি।',
  'nearby.avDoctorsHeading': 'ডাক্তার — পরের খালি সময়',
  'nearby.avNoDoctors': 'কোনো ডাক্তার পাওয়া যায়নি।',
  'nearby.avFullyBooked': 'সব সময় বুকড',
  'nearby.avBook': 'বুক করুন',
  'nearby.avNoCentre': 'বেছে নেওয়া এলাকায় কোনো সেন্টারে এই পরীক্ষা হয় না।',
  'nearby.avColCentre': 'সেন্টার',
  'nearby.avColPrice': 'দাম',
  'nearby.avColReport': 'রিপোর্টের সময়',
  'nearby.avColStatus': 'অবস্থা',
};
