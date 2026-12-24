const plugs: Record<string, [string, number, string]> = {
  India: ["C D M", 230, "50"],
  "United Kingdom": ["G", 230, "50"],
  "United States": ["A B", 120, "60"],
  Canada: ["A B", 120, "60"],
  Australia: ["I", 230, "50"],
  Germany: ["C F", 230, "50"],
  France: ["C E", 230, "50"],
  Japan: ["A B", 100, "50 / 60"],
  Singapore: ["G", 230, "50"],
  "United Arab Emirates": ["G", 230, "50"],
};
const phrases = [
  ["Greetings", "Hello", "नमस्ते", "నమస్కారం", "Hola"],
  [
    "Directions",
    "Where is the station?",
    "स्टेशन कहाँ है?",
    "స్టేషన్ ఎక్కడ ఉంది?",
    "¿Dónde está la estación?",
  ],
  [
    "Transport",
    "I need a taxi",
    "मुझे टैक्सी चाहिए",
    "నాకు టాక్సీ కావాలి",
    "Necesito un taxi",
  ],
  [
    "Hotel",
    "I have a reservation",
    "मेरी बुकिंग है",
    "నేను బుక్ చేసుకున్నాను",
    "Tengo una reserva",
  ],
  ["Food", "Water, please", "कृपया पानी दीजिए", "నీళ్లు ఇవ్వండి", "Agua, por favor"],
  ["Shopping", "How much?", "कितने का है?", "ఎంత?", "¿Cuánto cuesta?"],
  [
    "Emergency",
    "Please help me",
    "मेरी मदद कीजिए",
    "దయచేసి సహాయం చేయండి",
    "Ayúdeme, por favor",
  ],
  [
    "Medical",
    "I need a doctor",
    "मुझे डॉक्टर चाहिए",
    "నాకు డాక్టర్ కావాలి",
    "Necesito un médico",
  ],
  [
    "Questions",
    "Do you speak English?",
    "क्या आप अंग्रेज़ी बोलते हैं?",
    "మీరు ఇంగ్లీష్ మాట్లాడతారా?",
    "¿Habla inglés?",
  ],
];
const contacts = [
  ["India", "112", "https://112.gov.in/"],
  ["United States", "911", "https://www.911.gov/"],
  ["United Kingdom", "999", "https://www.gov.uk/contact-police"],
];
export const defaults = { plugs, phrases, contacts };
export type Reference = typeof defaults;
