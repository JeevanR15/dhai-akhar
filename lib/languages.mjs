// Everything we know about each language: names, Sarvam's code and voice, and the sample line.
// Odia is "or" here but "od-IN" for Sarvam.
// Every sample means: Mother is calling. Come home. The rice is hot. Eat.
// Written by Claude. Get a native speaker to check each one.
export const LANGUAGES = {
  te: { name: 'Telugu', sarvam: 'te-IN', model: 'bulbul:v4-flash', voice: 'kavitha_te_narration',
    sample: 'అమ్మ పిలుస్తోంది. ఇంటికి రా. అన్నం వేడిగా ఉంది. తిను.' },
  hi: { name: 'Hindi', sarvam: 'hi-IN', model: 'bulbul:v4-flash', voice: 'simran_hi_narration',
    sample: 'माँ बुला रही है। घर आ जाओ। चावल गरम है। खाना खा लो।' },
  mr: { name: 'Marathi', sarvam: 'mr-IN', model: 'bulbul:v4-flash', voice: 'neha_mr_narration',
    sample: 'आई बोलावते आहे. घरी ये. भात गरम आहे. जेवून घे.' },
  bn: { name: 'Bengali', sarvam: 'bn-IN', model: 'bulbul:v4-flash', voice: 'roopa_bn_conversational',
    sample: 'মা ডাকছে। বাড়ি এসো। ভাত গরম আছে। খেয়ে নাও।' },
  gu: { name: 'Gujarati', sarvam: 'gu-IN', model: 'bulbul:v4-flash', voice: 'pooja_gu_conversational',
    sample: 'મા બોલાવે છે. ઘરે આવ. ભાત ગરમ છે. જમી લે.' },
  pa: { name: 'Punjabi', sarvam: 'pa-IN', model: 'bulbul:v4-flash', voice: 'harpreet_pa_narration',
    sample: 'ਮਾਂ ਬੁਲਾ ਰਹੀ ਹੈ। ਘਰ ਆ ਜਾ। ਚੌਲ ਗਰਮ ਹਨ। ਖਾ ਲੈ।' },
  or: { name: 'Odia', sarvam: 'od-IN', model: 'bulbul:v3', voice: 'priya',
    sample: 'ମା ଡାକୁଛି। ଘରକୁ ଆସ। ଭାତ ଗରମ ଅଛି। ଖାଇ ଦିଅ।' },
  ta: { name: 'Tamil', sarvam: 'ta-IN', model: 'bulbul:v4-flash', voice: 'gokul_ta_narration',
    sample: 'அம்மா கூப்பிடுகிறாள். வீட்டுக்கு வா. சோறு சூடாக இருக்கிறது. சாப்பிடு.' },
  kn: { name: 'Kannada', sarvam: 'kn-IN', model: 'bulbul:v4-flash', voice: 'suchitra_kn_narration',
    sample: 'ಅಮ್ಮ ಕರೆಯುತ್ತಿದ್ದಾಳೆ. ಮನೆಗೆ ಬಾ. ಅನ್ನ ಬಿಸಿಯಾಗಿದೆ. ಊಟ ಮಾಡು.' },
  ml: { name: 'Malayalam', sarvam: 'ml-IN', model: 'bulbul:v3', voice: 'priya',
    sample: 'അമ്മ വിളിക്കുന്നു. വീട്ടിലേക്ക് വാ. ചോറ് ചൂടാണ്. കഴിച്ചോ.' },
};
