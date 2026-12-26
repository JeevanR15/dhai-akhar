// Every Bulbul v4 Flash voice that Sarvam lists under "Narration & stories" and "Conversational & companion".
// Copied on 26 December 2026 from https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices
const list = (narration, conversation) => ({ narration: narration.split(' ').filter(Boolean), conversation: conversation.split(' ').filter(Boolean) });

// "or" is Odia. "en" is English and "enhi" is mixed English and Hindi.
export const VOICES = {
  te: list('kavitha_te_narration tarun_te_narration lavanya_te_narration mounika_te_narration raviteja_te_narration venkat_te_narration chiranjeevi_te_stories harika_te_stories_dramatic',
    'kavitha_te_conversation pooja_te_conversation charan_te_companion sravani_te_companion'),
  hi: list('simran_hi_narration roopa_hi_narration shilpa_hi_narration tanya_hi_narration anand_hi_documentary mahesh_hi_documentary ratan_hi_documentary shubh_hi_stories_mixed shubh_hi_stories_dramatic mukul_hi_suspense advait_hi_character ashok_hi_character',
    'aayan_hi_conversational aditya_hi_conversational amit_hi_conversational ashutosh_hi_conversational kabir_hi_conversational kavya_hi_conversational manan_hi_conversational mani_hi_conversational mohit_hi_conversational rahul_hi_conversational roopa_hi_conversational shreya_hi_conversational sumit_hi_conversational tarun_hi_conversational ritu_hi_conversation sarika_hi_conversation simran_hi_conversation roopa_hi_companion shalini_hi_companion suman_hi_companion sanchita_hi_assistant simran_hi_assistant sanchita_hi_interview sanchita_hi_romantic ratan_hi_latenight ratan_hi_latenight_warm simran_hi_latenight'),
  mr: list('neha_mr_narration mrunal_mr_narration ritu_mr_narration soham_mr_narration mukul_mr_stories rupali_mr_stories',
    'ishita_mr_conversational nilesh_mr_conversation'),
  bn: list('bimal_bn_suspense', 'roopa_bn_conversational arnab_bn_conversation'),
  gu: list('', 'pooja_gu_conversational bhavik_gu_conversation'),
  pa: list('harpreet_pa_narration', 'anand_pa_conversation'),
  or: list('debasish_or_narration prasanta_or_documentary barsha_or_stories soumya_or_stories', 'niranjan_or_companion rashmita_or_companion'),
  ta: list('gokul_ta_narration vijay_ta_narration meenakshi_ta_narration senthil_ta_documentary aravind_ta_suspense', ''),
  kn: list('suchitra_kn_narration chaitra_kn_narration hamsa_kn_narration prajwal_kn_narration', 'chaitra_kn_conversation chetan_kn_conversation'),
  ml: list('', 'nimisha_ml_companion anagha_ml_companion midhun_ml_companion'),
  en: list('shubh_en_narration shubh_en_narration_gentle shubh_en_audiobook simran_en_narration sarang_en_narration girish_en_documentary aditi_en_stories chandrika_en_stories ishita_en_stories rustom_en_suspense varun_en_suspense',
    'amelia_en_conversational dev_en_conversational roopa_en_conversational sophia_en_conversational deven_en_conversation simran_en_conversation zarina_en_conversation aparna_en_companion sanchita_en_companion shalini_en_companion neha_en_latenight ritu_en_latenight simran_en_therapist'),
  enhi: list('', 'ishita_enhi_companion sanchita_enhi_companion shalini_enhi_companion shubh_enhi_companion simran_enhi_companion'),
};
const ALL = new Set(Object.values(VOICES).flatMap(v => [...v.narration, ...v.conversation]));
export const isVoice = id => ALL.has(id);

const big = s => s[0].toUpperCase() + s.slice(1);
export const voiceName = id => big(id.split('_')[0]);
// harika_te_stories_dramatic -> "Harika, stories dramatic"
export const voiceLabel = id =>
  `${voiceName(id)}, ${id.split('_').slice(2).join(' ').replace('conversational', 'conversation').replace('latenight', 'late night')}`;
