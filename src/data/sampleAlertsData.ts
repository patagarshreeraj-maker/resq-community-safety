import type {
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';

/**
 * Sample fictional Villages / Gram Panchayats tied directly to ResQ's
 * existing sample neighborhood road corridors so "View affected area on Map"
 * focuses the exact right zone and nearby open shelters.
 */
export const SAMPLE_VILLAGE_AREAS: VillagePanchayatArea[] = [
  {
    id: 'area-market-canal',
    nameEn: 'Market Road & Canal Belt',
    nameKn: 'ಮಾರುಕಟ್ಟೆ ರಸ್ತೆ ಮತ್ತು ಕಾಲುವೆ ಪ್ರದೇಶ',
    panchayatEn: 'Central Ward · Sample Panchayat A',
    panchayatKn: 'ಕೇಂದ್ರ ವಾರ್ಡ್ · ಮಾದರಿ ಪಂಚಾಯತ್ ಎ',
    descriptionEn: 'Low-lying market corridor near Main Circle and Central Bus Stand',
    descriptionKn: 'ಮುಖ್ಯ ವೃತ್ತ ಮತ್ತು ಕೇಂದ್ರ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರದ ತಗ್ಗು ಪ್ರದೇಶ',
    center: { lat: 15.3645, lng: 75.1285, x: 46, y: 55 },
    defaultZoom: 1.35,
  },
  {
    id: 'area-station-east',
    nameEn: 'Station Circle & Vidyanagar East',
    nameKn: 'ಸ್ಟೇಷನ್ ವೃತ್ತ ಮತ್ತು ವಿದ್ಯಾನಗರ ಪೂರ್ವ',
    panchayatEn: 'East Zone · Sample Panchayat B',
    panchayatKn: 'ಪೂರ್ವ ವಲಯ · ಮಾದರಿ ಪಂಚಾಯತ್ ಬಿ',
    descriptionEn: 'Eastern road corridor near Station Underpass and East Community Hall',
    descriptionKn: 'ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಮತ್ತು ಪೂರ್ವ ಸಮುದಾಯ ಭವನದ ಹತ್ತಿರದ ಪ್ರದೇಶ',
    center: { lat: 15.3672, lng: 75.1372, x: 72, y: 46 },
    defaultZoom: 1.35,
  },
  {
    id: 'area-bypass-west',
    nameEn: 'Bypass Avenue & West Highline',
    nameKn: 'ಬೈಪಾಸ್ ರಸ್ತೆ ಮತ್ತು ಪಶ್ಚಿಮ ಹೈಲೈನ್',
    panchayatEn: 'West Belt · Sample Panchayat C',
    panchayatKn: 'ಪಶ್ಚಿಮ ವಲಯ · ಮಾದರಿ ಪಂಚಾಯತ್ ಸಿ',
    descriptionEn: 'Western corridor near Bypass Ave South and West Polytechnic Gym',
    descriptionKn: 'ಬೈಪಾಸ್ ದಕ್ಷಿಣ ಮತ್ತು ವೆಸ್ಟ್ ಪಾಲಿಟೆಕ್ನಿಕ್ ಜಿಮ್ ಹತ್ತಿರದ ಪ್ರದೇಶ',
    center: { lat: 15.3635, lng: 75.1215, x: 33, y: 58 },
    defaultZoom: 1.35,
  },
  {
    id: 'area-high-ground-north',
    nameEn: 'High Ground North & Relief Cross',
    nameKn: 'ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶ ಮತ್ತು ರಿಲೀಫ್ ಕ್ರಾಸ್',
    panchayatEn: 'North Ridge · Sample Panchayat D',
    panchayatKn: 'ಉತ್ತರ ಎತ್ತರದ ಪ್ರದೇಶ · ಮಾದರಿ ಪಂಚಾಯತ್ ಡಿ',
    descriptionEn: 'Elevated dry ridge near High Ground Park and North Relief Shelter',
    descriptionKn: 'ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್ ಮತ್ತು ಉತ್ತರ ಪರಿಹಾರ ಆಶ್ರಯದ ಹತ್ತಿರದ ಎತ್ತರದ ಪ್ರದೇಶ',
    center: { lat: 15.3765, lng: 75.1295, x: 50, y: 20 },
    defaultZoom: 1.25,
  },
];

export const DEFAULT_PRIMARY_AREA_ID = 'area-market-canal';

/**
 * Generates deterministic fictional demo alerts anchored around a reference timestamp
 * so timestamps and freshness stay realistic without inventing official government feeds.
 */
export function buildInitialDemoAlerts(nowMs: number = Date.now()): EmergencyAlert[] {
  const min = 60_000;
  return [
    {
      id: 'demo-alert-market-flood',
      hazardType: 'flooded_road',
      severity: 'high',
      trustTier: 'fictional_demo',
      lifecycleStatus: 'active',
      areaId: 'area-market-canal',
      affectedRadiusPercent: 11,
      mapFocusPoint: { lat: 15.3645, lng: 75.1275, x: 44, y: 54 },
      issuedAtEpochMs: nowMs - 28 * min,
      updatedAtEpochMs: nowMs - 10 * min,
      expiresAtEpochMs: nowMs + 240 * min,
      issuedLabel: '10:15 AM',
      updatedLabel: '10:38 AM',
      expiresLabel: '4:00 PM',
      sourceNameEn: 'ResQ Practice Desk (Fictional Demo)',
      sourceNameKn: 'ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಮಾದರಿ ಮಾಹಿತಿ)',
      verificationNoteEn:
        'DEMO ALERT — Fictional practice alert built into ResQ. Not a real emergency warning.',
      verificationNoteKn:
        'ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಇದು ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಮಾತ್ರ. ಇದು ನಿಜವಾದ ತುರ್ತು ಎಚ್ಚರಿಕೆ ಅಲ್ಲ.',
      linkedPlaceId: 'hazard-market-flood',
      linkedRoadSegmentIds: ['r-market-west'],
      linkedShelterId: 'shelter-north-relief',
      copy: {
        en: {
          title: 'Deep water blocking Market Road',
          plainSummary:
            'Standing water (about 0.9 m) is blocking Market Road between West End and Main Circle. Do not walk or drive across this road.',
          spokenScript:
            'Demo alert. High risk. Deep water is blocking Market Road in Market Road and Canal Belt. Do not walk or drive across Market Road. Tap the green button to see this area and a safe shelter route on the map.',
          areaLandmarkNote: 'Market Road between Market West End and Main Circle',
          placeholderSteps: [
            'DEMO REMINDER — Stay away from deep or moving floodwater on Market Road.',
            'DEMO REMINDER — Use North Main Road or Bypass Avenue to reach open shelters.',
            'PLACEHOLDER — Replace these demo notes with verified local disaster authority guidance before field use.',
          ],
        },
        kn: {
          title: 'ಮಾರುಕಟ್ಟೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ',
          plainSummary:
            'ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿ ಮತ್ತು ಮುಖ್ಯ ವೃತ್ತದ ನಡುವೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ. ಈ ರಸ್ತೆಯಲ್ಲಿ ನಡೆಯಬೇಡಿ ಅಥವಾ ವಾಹನ ಚಲಾಯಿಸಬೇಡಿ.',
          spokenScript:
            'ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ಮಾರುಕಟ್ಟೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ. ಈ ರಸ್ತೆಯಲ್ಲಿ ಹೋಗಬೇಡಿ. ನಕ್ಷೆಯಲ್ಲಿ ಸುರಕ್ಷಿತ ಆಶ್ರಯ ದಾರಿ ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿರಿ.',
          areaLandmarkNote: 'ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿ ಮತ್ತು ಮುಖ್ಯ ವೃತ್ತದ ನಡುವೆ',
          placeholderSteps: [
            'ಮಾದರಿ ಸೂಚನೆ — ನಿಂತಿರುವ ಅಥವಾ ಹರಿಯುವ ನೀರಿನಲ್ಲಿ ನಡೆಯಬೇಡಿ.',
            'ಮಾದರಿ ಸೂಚನೆ — ತೆರೆದ ಆಶ್ರಯಕ್ಕೆ ಹೋಗಲು ಉತ್ತರ ಮುಖ್ಯ ರಸ್ತೆ ಬಳಸಿ.',
            'ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಮೊದಲು ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಸೂಚನೆಗಳನ್ನು ಸೇರಿಸಿ.',
          ],
        },
      },
    },
    {
      id: 'demo-alert-bypass-wires',
      hazardType: 'fallen_tree_wires',
      severity: 'high',
      trustTier: 'verified_local_demo',
      lifecycleStatus: 'updated',
      areaId: 'area-bypass-west',
      affectedRadiusPercent: 10,
      mapFocusPoint: { lat: 15.3612, lng: 75.1225, x: 35, y: 64 },
      issuedAtEpochMs: nowMs - 45 * min,
      updatedAtEpochMs: nowMs - 14 * min,
      expiresAtEpochMs: nowMs + 180 * min,
      issuedLabel: '10:00 AM',
      updatedLabel: '10:34 AM',
      expiresLabel: '3:00 PM',
      sourceNameEn: 'Sample Panchayat Volunteer Check (Demo Preview)',
      sourceNameKn: 'ಮಾದರಿ ಪಂಚಾಯತ್ ಸ್ವಯಂಸೇವಕ ಪರಿಶೀಲನೆ (ಪ್ರದರ್ಶನ)',
      verificationNoteEn:
        'DEMO PREVIEW of a Verified Local Report — shows how a volunteer-checked update looks. Not a live report.',
      verificationNoteKn:
        'ಸ್ಥಳೀಯ ಸ್ವಯಂಸೇವಕರು ಪರಿಶೀಲಿಸಿದ ವರದಿಯ ಪ್ರದರ್ಶನ ಮಾದರಿ — ಇದು ನೇರ ವರದಿ ಅಲ್ಲ.',
      linkedPlaceId: 'hazard-bypass-tree',
      linkedRoadSegmentIds: ['r-bypass-3'],
      linkedShelterId: 'shelter-west-college',
      copy: {
        en: {
          title: 'Fallen tree and power line on Bypass Ave South',
          plainSummary:
            'A large tree and downed electric wire are blocking Bypass Ave South near Old Bus Stand. Stay clear of the road and wet poles.',
          spokenScript:
            'Demo preview of verified local report. High risk. A fallen tree and downed wire are blocking Bypass Avenue South. Stay far away from fallen wires. Tap the green button to view the affected road on the map.',
          areaLandmarkNote: 'Bypass Ave South, south of Market West End',
          placeholderSteps: [
            'DEMO REMINDER — Keep at least 10 meters away from fallen trees and hanging wires.',
            'DEMO REMINDER — Open West Polytechnic Gym shelter lies north of this blockage.',
            'PLACEHOLDER — Replace with verified local utility & disaster desk guidance.',
          ],
        },
        kn: {
          title: 'ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ',
          plainSummary:
            'ಹಳೆಯ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರ ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ. ರಸ್ತೆ ಮತ್ತು ಕಂಬಗಳಿಂದ ದೂರವಿರಿ.',
          spokenScript:
            'ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ವರದಿಯ ಪ್ರದರ್ಶನ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ. ತಂತಿಗಳಿಂದ ದೂರವಿರಿ. ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿರಿ.',
          areaLandmarkNote: 'ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿಯ ದಕ್ಷಿಣಕ್ಕೆ, ಬೈಪಾಸ್ ರಸ್ತೆ',
          placeholderSteps: [
            'ಮಾದರಿ ಸೂಚನೆ — ಬಿದ್ದ ವಿದ್ಯುತ್ ತಂತಿ ಮತ್ತು ಒದ್ದೆ ಕಂಬಗಳಿಂದ ದೂರವಿರಿ.',
            'ಮಾದರಿ ಸೂಚನೆ — ವೆಸ್ಟ್ ಪಾಲಿಟೆಕ್ನಿಕ್ ಆಶ್ರಯವು ಈ ತಡೆಯ ಉತ್ತರದಲ್ಲಿದೆ.',
            'ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಸೇರಿಸಿ.',
          ],
        },
      },
    },
    {
      id: 'demo-alert-station-rising',
      hazardType: 'rising_water',
      severity: 'medium',
      trustTier: 'unverified_local_demo',
      lifecycleStatus: 'active',
      areaId: 'area-station-east',
      affectedRadiusPercent: 10,
      mapFocusPoint: { lat: 15.3645, lng: 75.1362, x: 70, y: 54 },
      issuedAtEpochMs: nowMs - 16 * min,
      updatedAtEpochMs: nowMs - 16 * min,
      expiresAtEpochMs: nowMs + 150 * min,
      issuedLabel: '10:41 AM',
      updatedLabel: '10:41 AM',
      expiresLabel: '2:30 PM',
      sourceNameEn: 'Sample Resident Note (Unverified Demo)',
      sourceNameKn: 'ಮಾದರಿ ನಿವಾಸಿ ವರದಿ (ದೃಢೀಕರಿಸಿಲ್ಲ)',
      verificationNoteEn:
        'UNVERIFIED DEMO REPORT — Not yet confirmed by a local coordinator. Do not panic or forward as confirmed news.',
      verificationNoteKn:
        'ದೃಢೀಕರಿಸದ ಪ್ರದರ್ಶನ ವರದಿ — ಇನ್ನೂ ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳು ಪರಿಶೀಲಿಸಿಲ್ಲ. ಗಾಬರಿಯಾಗಬೇಡಿ ಅಥವಾ ಖಚಿತ ಸುದ್ದಿಯಂತೆ ಹಂಚಬೇಡಿ.',
      linkedPlaceId: 'hazard-station-rising',
      linkedRoadSegmentIds: ['r-market-east'],
      linkedShelterId: 'shelter-east-hall',
      copy: {
        en: {
          title: 'Rising stormwater reported near Station Underpass',
          plainSummary:
            'A resident reported water rising near Station Rd Underpass. This report is not yet confirmed — avoid low underpasses if heavy rain continues.',
          spokenScript:
            'Unverified demo report. Medium caution. Rising water was reported near Station Road Underpass in Station Circle and Vidyanagar East. This report is not yet confirmed. Tap the green button to check the map.',
          areaLandmarkNote: 'Market Road East near Station Circle underpass',
          placeholderSteps: [
            'DEMO REMINDER — Wait for confirmation before spreading this report.',
            'DEMO REMINDER — East Community Hall shelter is open north on Station Rd.',
            'PLACEHOLDER — Replace with verified district advisories in real deployment.',
          ],
        },
        kn: {
          title: 'ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ನೀರು ಏರುತ್ತಿರುವ ವರದಿ',
          plainSummary:
            'ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ಮಳೆನೀರು ಏರುತ್ತಿದೆ ಎಂದು ನಿವಾಸಿಯೊಬ್ಬರು ತಿಳಿಸಿದ್ದಾರೆ. ಇದು ಇನ್ನೂ ದೃಢಪಟ್ಟಿಲ್ಲ — ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ.',
          spokenScript:
            'ದೃಢೀಕರಿಸದ ಪ್ರದರ್ಶನ ವರದಿ. ಮಧ್ಯಮ ಎಚ್ಚರಿಕೆ. ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ನೀರು ಏರುತ್ತಿರುವ ವರದಿ ಬಂದಿದೆ. ಇದು ಇನ್ನೂ ದೃಢಪಟ್ಟಿಲ್ಲ. ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿರಿ.',
          areaLandmarkNote: 'ಸ್ಟೇಷನ್ ವೃತ್ತದ ಹತ್ತಿರ, ಮಾರುಕಟ್ಟೆ ಪೂರ್ವ ರಸ್ತೆ',
          placeholderSteps: [
            'ಮಾದರಿ ಸೂಚನೆ — ದೃಢಪಡುವವರೆಗೆ ಈ ವರದಿಯನ್ನು ಮುಂದಕ್ಕೆ ಹಂಚಬೇಡಿ.',
            'ಮಾದರಿ ಸೂಚನೆ — ಪೂರ್ವ ಸಮುದಾಯ ಭವನ ಆಶ್ರಯವು ಉತ್ತರದಲ್ಲಿ ತೆರೆದಿದೆ.',
            'ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಸೂಚನೆಗಳನ್ನು ಸೇರಿಸಿ.',
          ],
        },
      },
    },
    {
      id: 'demo-alert-canal-watch',
      hazardType: 'heavy_rain_watch',
      severity: 'low',
      trustTier: 'fictional_demo',
      lifecycleStatus: 'active',
      areaId: 'area-market-canal',
      affectedRadiusPercent: 9,
      mapFocusPoint: { lat: 15.3585, lng: 75.1355, x: 66, y: 72 },
      issuedAtEpochMs: nowMs - 32 * min,
      updatedAtEpochMs: nowMs - 20 * min,
      expiresAtEpochMs: nowMs + 300 * min,
      issuedLabel: '10:20 AM',
      updatedLabel: '10:29 AM',
      expiresLabel: '5:00 PM',
      sourceNameEn: 'ResQ Practice Desk (Fictional Demo)',
      sourceNameKn: 'ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಮಾದರಿ ಮಾಹಿತಿ)',
      verificationNoteEn:
        'DEMO ALERT — Low-level practice advisory for testing calm updates.',
      verificationNoteKn:
        'ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಕಡಿಮೆ ಮಟ್ಟದ ಅಭ್ಯಾಸ ಸೂಚನೆ.',
      linkedPlaceId: 'hazard-canal-bridge',
      linkedRoadSegmentIds: ['r-canal-east'],
      linkedShelterId: 'shelter-north-relief',
      copy: {
        en: {
          title: 'Shallow waterlogging watch near East Canal Bridge',
          plainSummary:
            'Light water pooling is reported near East Canal Bridge curb. Walk slowly and watch for deeper water if rain increases.',
          spokenScript:
            'Demo advisory. Low risk. Shallow waterlogging watch near East Canal Bridge in Market Road and Canal Belt. Walk carefully and check updates if rain increases.',
          areaLandmarkNote: 'East Canal Bridge along Canal Bridge Rd',
          placeholderSteps: [
            'DEMO REMINDER — Keep your phone charged and save family contacts offline.',
            'PLACEHOLDER — Replace with authorized local weather advisories before live use.',
          ],
        },
        kn: {
          title: 'ಪೂರ್ವ ಕಾಲುವೆ ಸೇತುವೆ ಹತ್ತಿರ ಸ್ವಲ್ಪ ನೀರು ನಿಂತಿದೆ',
          plainSummary:
            'ಪೂರ್ವ ಕಾಲುವೆ ಸೇತುವೆ ಬದಿಯಲ್ಲಿ ಸ್ವಲ್ಪ ನೀರು ನಿಂತಿದೆ. ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ ಮತ್ತು ಮಳೆ ಹೆಚ್ಚಾದರೆ ಎಚ್ಚರವಾಗಿರಿ.',
          spokenScript:
            'ಪ್ರದರ್ಶನ ಸೂಚನೆ. ಕಡಿಮೆ ಅಪಾಯ. ಪೂರ್ವ ಕಾಲುವೆ ಸೇತುವೆ ಹತ್ತಿರ ಸ್ವಲ್ಪ ನೀರು ನಿಂತಿದೆ. ಎಚ್ಚರಿಕೆಯಿಂದ ನಡೆಯಿರಿ.',
          areaLandmarkNote: 'ಕಾಲುವೆ ಸೇತುವೆ ರಸ್ತೆ',
          placeholderSteps: [
            'ಮಾದರಿ ಸೂಚನೆ — ಫೋನ್ ಚಾರ್ಜ್ ಇಟ್ಟುಕೊಳ್ಳಿ ಮತ್ತು ಕುಟುಂಬದ ಸಂಖ್ಯೆಗಳನ್ನು ಉಳಿಸಿ.',
            'ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಅಧಿಕೃತ ಹವಾಮಾನ ಸೂಚನೆಗಳನ್ನು ಸೇರಿಸಿ.',
          ],
        },
      },
    },
    {
      id: 'demo-alert-north-cleared',
      hazardType: 'all_clear_update',
      severity: 'low',
      trustTier: 'fictional_demo',
      lifecycleStatus: 'expired',
      areaId: 'area-high-ground-north',
      affectedRadiusPercent: 9,
      mapFocusPoint: { lat: 15.3765, lng: 75.1155, x: 18, y: 21 },
      issuedAtEpochMs: nowMs - 240 * min,
      updatedAtEpochMs: nowMs - 110 * min,
      expiresAtEpochMs: nowMs - 40 * min,
      issuedLabel: '6:40 AM',
      updatedLabel: '8:50 AM',
      expiresLabel: '10:00 AM (Ended)',
      sourceNameEn: 'ResQ Practice Desk (Fictional Demo)',
      sourceNameKn: 'ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಮಾದರಿ ಮಾಹಿತಿ)',
      verificationNoteEn:
        'EXPIRED DEMO ALERT — Kept below active alerts for reference only.',
      verificationNoteKn:
        'ಅವಧಿ ಮುಗಿದ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಉಲ್ಲೇಖಕ್ಕಾಗಿ ಮಾತ್ರ ಇಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.',
      linkedPlaceId: 'safe-high-ground',
      linkedRoadSegmentIds: [],
      linkedShelterId: 'shelter-north-relief',
      copy: {
        en: {
          title: 'Morning wind advisory ended in High Ground North',
          plainSummary:
            'This earlier sample morning wind advisory has ended. High Ground Park and North Ring Rd remain clear in this demo scenario.',
          spokenScript:
            'Expired demo alert for reference only. Morning wind advisory in High Ground North has ended.',
          areaLandmarkNote: 'North Ring Rd & High Ground Park',
          placeholderSteps: [
            'DEMO NOTE — Expired alerts stay visibly marked so older warnings are never confused with active hazards.',
          ],
        },
        kn: {
          title: 'ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶದ ಬೆಳಗಿನ ಗಾಳಿ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ',
          plainSummary:
            'ಈ ಹಿಂದಿನ ಬೆಳಗಿನ ಗಾಳಿ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ. ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್ ಮತ್ತು ಉತ್ತರ ರಿಂಗ್ ರಸ್ತೆ ಈಗ ಸ್ಪಷ್ಟವಾಗಿವೆ.',
          spokenScript:
            'ಅವಧಿ ಮುಗಿದ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶದ ಬೆಳಗಿನ ಗಾಳಿ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ.',
          areaLandmarkNote: 'ಉತ್ತರ ರಿಂಗ್ ರಸ್ತೆ ಮತ್ತು ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್',
          placeholderSteps: [
            'ಮಾದರಿ ಸೂಚನೆ — ಹಳೆಯ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಂದ ಸ್ಪಷ್ಟವಾಗಿ ಬೇರ್ಪಡಿಸಲಾಗುತ್ತದೆ.',
          ],
        },
      },
    },
  ];
}

/**
 * Creates a fresh fictional demo alert when the team clicks "Simulate new demo alert"
 * to test inbox sorting, unread counts, and spoken announcements.
 */
export function createSimulatedIncomingDemoAlert(
  area: VillagePanchayatArea,
  nowMs: number = Date.now()
): EmergencyAlert {
  const timeLabel = new Date(nowMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const expiresLabel = new Date(nowMs + 180 * 60_000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    id: `demo-alert-sim-${nowMs}`,
    hazardType: 'rising_water',
    severity: 'high',
    trustTier: 'fictional_demo',
    lifecycleStatus: 'active',
    areaId: area.id,
    affectedRadiusPercent: 10,
    mapFocusPoint: area.center,
    issuedAtEpochMs: nowMs,
    updatedAtEpochMs: nowMs,
    expiresAtEpochMs: nowMs + 180 * 60_000,
    issuedLabel: timeLabel,
    updatedLabel: timeLabel,
    expiresLabel,
    sourceNameEn: 'ResQ Practice Desk (Simulated Incoming Demo)',
    sourceNameKn: 'ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಹೊಸ ಪ್ರದರ್ಶನ)',
    verificationNoteEn:
      'SIMULATED DEMO ALERT — Created by your test control for practice. Not a live emergency broadcast.',
    verificationNoteKn:
      'ಅಭ್ಯಾಸಕ್ಕಾಗಿ ರಚಿಸಲಾದ ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಇದು ನಿಜವಾದ ತುರ್ತು ಪ್ರಸಾರ ಅಲ್ಲ.',
    linkedRoadSegmentIds: [],
    linkedShelterId: 'shelter-north-relief',
    copy: {
      en: {
        title: `Test flood watch in ${area.nameEn}`,
        plainSummary: `Simulated demo alert for ${area.nameEn}. Check nearby open shelters on the Emergency Map and practice using spoken read-aloud.`,
        spokenScript: `New simulated demo alert. High risk. Test flood watch in ${area.nameEn}. This is a practice alert only. Tap the green button to see this area on the map.`,
        areaLandmarkNote: area.descriptionEn,
        placeholderSteps: [
          'DEMO REMINDER — This simulated alert helps test unread badges and map focus.',
          'PLACEHOLDER — Live public alerts require authorized government or telecom partnerships.',
        ],
      },
      kn: {
        title: `${area.nameKn} ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರದರ್ಶನ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ`,
        plainSummary: `${area.nameKn} ಪ್ರದೇಶಕ್ಕಾಗಿ ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ನಕ್ಷೆಯಲ್ಲಿ ಹತ್ತಿರದ ತೆರೆದ ಆಶ್ರಯಗಳನ್ನು ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿರಿ.`,
        spokenScript: `ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ${area.nameKn} ಪ್ರದೇಶದಲ್ಲಿ ಅಭ್ಯಾಸ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ. ಇದು ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಮಾತ್ರ.`,
        areaLandmarkNote: area.descriptionKn,
        placeholderSteps: [
          'ಮಾದರಿ ಸೂಚನೆ — ಹೊಸ ಎಚ್ಚರಿಕೆ ಮತ್ತು ನಕ್ಷೆ ಜಂಪ್ ಪರೀಕ್ಷಿಸಲು ಇದನ್ನು ಬಳಸಲಾಗಿದೆ.',
          'ಸೂಚನೆ — ನೇರ ಸಾರ್ವಜನಿಕ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪಾಲುದಾರಿಕೆ ಅಗತ್ಯವಿದೆ.',
        ],
      },
    },
  };
}
