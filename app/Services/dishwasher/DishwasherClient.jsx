"use client";
import { useState } from 'react';
import NextImage from 'next/image';
import Link from 'next/link';
import CtaBanner from '../../Components/CTA';
import ReviewsSection from '../../Components/ReviewsSection';
import MeetYourEngineer from '../../Components/MeetYourEngineer';
import {
  IconShield, IconPin, IconTag, IconClock, IconCheck, IconArrow,
  IconPhone, IconChat,
  IconWrench, IconDrop, IconCert,
} from '../_shared/icons';

const DEFAULT_PHONE_DISPLAY = "+44 7800 657141";
const DEFAULT_PHONE_TEL = "+447800657141";
const WHATSAPP_NUMBER = "447800657141";

const SHOW_OFFER = false;
const OFFER_TEXT = "Offer text and end date go here.";

const defaultHero = {
  image: "/dishwasher1.webp",
  imageAlt: "Engineer plumbing in a dishwasher in Watford",
  badge: "Local since 2007 | Leak checked before we leave | Fixed price before we start",
  title: "Dishwasher Installation",
  titleHighlight: "in Watford",
  paragraph:
    "New dishwasher? We plumb it in, connect the water and waste, test every joint for leaks and run a cycle before we leave, so it is ready for the first wash. Most fits take under an hour.",
  primaryButton: "Get my free quote",
  callLabel: "Call:",
  phoneDisplay: DEFAULT_PHONE_DISPLAY,
  phoneTel: DEFAULT_PHONE_TEL,
};

const defaultTrustLabels = [
  "Gas Safe No. 574111",
  "Local since 2007",
  "Fixed price before we start",
  "Open 7 days a week",
];

const defaultFaqSection = {
  eyebrow: "FAQ",
  title: "Frequently Asked Questions",
  subtitle: "Still unsure? Call or WhatsApp us and we will help.",
};

const defaultServiceDetails = [
  {
    title: "How do you fit my dishwasher?",
    tab: "Fitting Process",
    image: "/dishwasher-fitting.webp",
    paras: [
      "We connect the cold water supply, link the waste pipe to your drain, fit a new isolation valve where needed, and tidy the pipework. Then we level the dishwasher so it sits firm and runs quietly, slide it into place and test it.",
    ],
    alt: "Engineer plumbing in a dishwasher in Watford",
  },
  {
    title: "Do you test for leaks?",
    tab: "Leak Testing",
    image: "/test leakage-01.webp",
    paras: [
      "Yes. We check every joint and run a test cycle before we leave, so you know the dishwasher fills, drains and runs properly. No leaks, no wobble, and ready to use.",
    ],
    alt: "Leak checked dishwasher connections",
  },
  {
    title: "What if there is no plumbing in place?",
    tab: "New Plumbing",
    image: "/new plumbing-01.webp",
    paras: [
      "If your kitchen or utility room has no water or waste point for a dishwasher, we can add one. We run a new water supply and waste pipe, fit a valve and connect the drain, so the dishwasher can go where you want it.",
    ],
    alt: "New plumbing for a dishwasher in a kitchen",
  },
  {
    title: "Can you fit a dishwasher in any kitchen?",
    tab: "Kitchen Types",
    image: "/kitchen types-01.webp",
    paras: [
      "Most kitchens, yes. We check the space, the height under the worktop and the pipework first. Freestanding and slimline dishwashers fit most kitchens. For integrated models, we plumb in the dishwasher and work with your kitchen fitter on the door panel.",
    ],
    alt: "Engineer checking space for a new dishwasher",
  },
  {
    title: "Can you take my old dishwasher away?",
    tab: "Removal",
    image: "/removal-01.webp",
    paras: [
      "Yes. We disconnect your old dishwasher, cap the pipes if needed, and can take the old machine away and leave the space clear.",
    ],
    alt: "Old dishwasher removed after a new fit",
  },
  {
    title: "Are your prices clear?",
    tab: "Clear Pricing",
    image: "/dishwasher-clear pricing-01.webp",
    paras: [
      "Yes. You get a fixed price before we start, with no hidden extras. Tell us whether the plumbing is already in place, and whether you want the old machine removed, and we will give you a price.",
    ],
    alt: "Fixed price dishwasher installation quote",
  },
  {
    title: "Why choose AR Heating?",
    tab: "Why Us",
    image: "/dishwasher-why us-01.webp",
    paras: [
      "We are a local Watford company, trading since 2007, and every gas job is done under our Gas Safe registration, No. 574111. We give you a fixed price before we start, turn up when we say we will, and leave your home as clean as we found it. If something is not worth doing, we tell you.",
    ],
    alt: "Gas Safe registered AR Heating engineer",
  },
  {
    title: "Why use a professional to fit a dishwasher?",
    tab: "Professional Fit",
    image: "/professional fit-01.webp",
    paras: [
      "Plumbing in a dishwasher looks simple, but a loose joint or a badly placed waste pipe can leak slowly for weeks before you notice. By then, the water may have damaged your floor or the kitchen units. A poor waste connection can also let dirty water flow back into the machine. We fit it right the first time, test it, and check for leaks before we leave.",
    ],
    alt: "Leak under a dishwasher from a poor fit",
  },
  {
    title: "How do I get ready for the fit?",
    tab: "Preparation",
    image: "/preprations-01.webp",
    paras: [
      "Clear the space where the dishwasher will go, and make sure the old machine is empty. Keep the new dishwasher in its box until we arrive, along with the hoses and fittings which came with it. If your kitchen is being fitted, let us know the date, and we can book the fit to suit your kitchen fitter.",
    ],
    alt: "New dishwasher delivered ready for fitting",
  },
  {
    title: "What is an isolation valve and do I need one?",
    tab: "Isolation Valve",
    image: "/valve-01.webp",
    paras: [
      "An isolation valve lets you turn off the water to the dishwasher without turning off the whole house. If the dishwasher leaks, or needs moving or repairing, you can stop the water in seconds. If your kitchen does not have one, we fit one as part of the job.",
    ],
    alt: "Isolation valve for a dishwasher water supply",
  },
  {
    title: "Where do you cover?",
    tab: "Areas Covered",
    image: "/dishwasher-area.webp",
    paras: [
      "We are based at Unit 24, The Roundway, Watford, WD18 6LB, and fit dishwashers across Watford, Bushey, Rickmansworth, Hemel Hempstead, St Albans, Harrow, Pinner, Stanmore, Edgware, Ruislip and Northolt. We are Gas Safe registered (No. 574111), fully insured, and you can check our number on the Gas Safe Register before we arrive.",
    ],
    alt: "AR Heating engineer at a home in Watford",
  },
];

// Icons stay in code; labels come from the database by index
const trustIcons = [<IconShield key="s" />, <IconPin key="p" />, <IconTag key="t" />, <IconClock key="c" />];

const relatedServices = [
  {
    title: "Washing Machine Installation",
    desc: "Plumbed in and tested.",
    href: "/Services/washing-machine",
    icon: <IconCert />,
  },
  {
    title: "General Plumbing",
    desc: "Leaks, taps and blockages.",
    href: "/Services/general-plumbing",
    icon: <IconDrop />,
  },
  {
    title: "General Installation",
    desc: "Taps, valves and appliances.",
    href: "/Services/general-installation",
    icon: <IconWrench />,
  },
];

const defaultFaqs = [
  { q: "How long does the fit take?", a: "Most fits take under an hour when the plumbing is already in place." },
  { q: "Do you check for leaks?", a: "Yes. We test every joint and run a cycle before we leave." },
  { q: "Can you take my old dishwasher away?", a: "Yes. We can remove the old machine and clear the space." },
  { q: "Can you add plumbing if there is none?", a: "Yes. We can run a new water supply and waste so the dishwasher can go where you want." },
  { q: "Can you fit an integrated dishwasher?", a: "Yes. We plumb it in and work with your kitchen fitter on the door and panels." },
  { q: "Can you move my dishwasher to another spot?", a: "Yes. We can move the water and waste to a new spot, such as a utility room." },
  { q: "Do I need to be home?", a: "Yes, someone needs to be home to let us in and check the dishwasher before we leave." },
  { q: "Do I need an isolation valve?", a: "Yes. It lets you turn off the water to the dishwasher fast if it leaks. We fit one if you do not have one." },
  { q: "What do I need to do before you arrive?", a: "Clear the space, empty the old machine, and keep the new dishwasher and its hoses ready." },
  { q: "Can you fit a dishwasher I bought online?", a: "Yes. We fit dishwashers bought from any shop. Keep the hoses which came with it." },
  { q: "Can you share a waste pipe with my sink?", a: "Yes. In most kitchens the dishwasher waste joins the sink waste through a suitable trap or connector." },
  { q: "Can you fit a dishwasher in any kitchen?", a: "Most kitchens, yes. We check the space and pipes first." },
];

const days = ["Any day", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const inputClass =
  "w-full border border-gray-200 bg-gray-50 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition";

const Eyebrow = ({ children, light = false }) => (
  <p className={`inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] mb-3 ${light ? 'text-orange-300' : 'text-orange-500'}`}>
    <span className="w-8 h-[3px] rounded-full bg-orange-500" />
    {children}
  </p>
);

// Use the database array only when it is a non-empty array, otherwise keep the default
const pickArray = (value, fallback) =>
  Array.isArray(value) && value.length > 0 ? value : fallback;

export default function DishwasherClient({ content }) {
  const [openIndex, setOpenIndex] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [form, setForm] = useState({ name: "", phone: "", postcode: "", make: "", day: "Any day" });

  // Merge database content over the defaults
  const c = content && typeof content === "object" ? content : {};
  const hero = { ...defaultHero, ...(c.hero || {}) };
  const faqSection = { ...defaultFaqSection, ...(c.faqSection || {}) };
  const trustLabels = pickArray(c.trustItems, defaultTrustLabels);
  const faqs = pickArray(c.faqs, defaultFaqs);
  // If a tab has no image in the database, keep the default image at the same position
  const serviceDetails = pickArray(c.serviceDetails, defaultServiceDetails).map((s, i) => ({
    ...s,
    image: s.image || defaultServiceDetails[i]?.image || "",
  }));

  const PHONE_DISPLAY = hero.phoneDisplay;
  const PHONE_TEL = hero.phoneTel;
  const badgeParts = String(hero.badge).split("|").map((part) => part.trim());

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleBook = (e) => {
    e.preventDefault();
    const message =
      `Dishwasher installation request%0A` +
      `Name: ${encodeURIComponent(form.name)}%0A` +
      `Phone: ${encodeURIComponent(form.phone)}%0A` +
      `Postcode: ${encodeURIComponent(form.postcode)}%0A` +
      `Machine make/model: ${encodeURIComponent(form.make || "Not given")}%0A` +
      `Preferred day: ${encodeURIComponent(form.day)}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
  };

  return (
    <div className="pb-20 md:pb-0 bg-white text-gray-900">
      {/* Schema Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "HVACBusiness",
                "@id": "https://www.arheatingservice.co.uk/#business",
                "name": "AR Heating",
                "url": "https://www.arheatingservice.co.uk",
                "telephone": "+447800657141",
                "email": "info@arheatingservice.co.uk",
                "foundingDate": "2007",
                "address": {
                  "@type": "PostalAddress",
                  "streetAddress": "Unit 24 The Roundway",
                  "addressLocality": "Watford",
                  "postalCode": "WD18 6LB",
                  "addressCountry": "GB"
                },
                "areaServed": [
                  "Watford", "Bushey", "Rickmansworth", "Hemel Hempstead", "St Albans",
                  "Harrow", "Pinner", "Stanmore", "Edgware", "Ruislip", "Northolt"
                ],
                "hasCredential": {
                  "@type": "EducationalOccupationalCredential",
                  "credentialCategory": "Gas Safe Register",
                  "identifier": "574111"
                }
              },
              {
                "@type": "Service",
                "name": "Dishwasher Installation in Watford",
                "serviceType": "Dishwasher Installation",
                "provider": { "@id": "https://www.arheatingservice.co.uk/#business" },
                "areaServed": "Watford"
              },
              {
                "@type": "FAQPage",
                "mainEntity": faqs.map((f) => ({
                  "@type": "Question",
                  "name": f.q,
                  "acceptedAnswer": { "@type": "Answer", "text": f.a }
                }))
              }
            ]
          }).replace(/</g, "\\u003c")
        }}
      />

      {SHOW_OFFER && (
        <div className="bg-orange-500 text-white text-center text-sm md:text-base font-semibold px-6 py-3">
          {OFFER_TEXT}
        </div>
      )}

      {/* ============ HERO ============ */}
      <section className="relative w-full min-h-[680px] flex items-center justify-center overflow-hidden pb-32 pt-36">
        <NextImage
          src={hero.image}
          alt={hero.imageAlt}
          fill
          priority
          sizes="100vw"
          quality={70}
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#021f33]/95 via-[#02466f]/90 to-[#027cc1]/70" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative z-20 w-full px-4 sm:px-8 lg:px-12 flex flex-col items-center justify-center text-center">
          <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 text-white text-sm font-semibold px-4 py-2 rounded-full mb-6">
              <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
              {badgeParts.join(" \u00A0|\u00A0 ")}
            </span>

            <h1 className="text-3xl md:text-5xl font-extrabold mb-6 tracking-tight text-white leading-[1.05] text-center">
              {hero.title} <span className="text-orange-500">{hero.titleHighlight}</span>
            </h1>

            <p className="text-base md:text-xl text-sky-50/90 max-w-2xl mx-auto font-medium leading-relaxed text-center">
              {hero.paragraph}
            </p>

            <div className="flex flex-wrap justify-center items-center gap-4 mt-9 w-full">
              <Link href="/contact" className="inline-flex items-center justify-center gap-2 bg-orange-500 text-white px-8 py-4 rounded-xl font-bold shadow-lg shadow-orange-500/30 hover:bg-orange-600 hover:-translate-y-0.5 transition-all">
                {hero.primaryButton} <IconArrow />
              </Link>
              <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center justify-center gap-2 border-2 border-white/70 text-white px-8 py-4 rounded-xl font-bold hover:bg-white hover:text-[#027cc1] transition-colors">
                <IconPhone /> {hero.callLabel} {PHONE_DISPLAY}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TRUST STRIP ============ */}
      <section className="relative z-20 -mt-16 px-6">
        <div className="max-w-6xl mx-auto bg-white rounded-3xl shadow-2xl shadow-sky-900/10 border border-gray-100 grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-gray-100">
          {trustLabels.map((label, i) => (
            <div key={i} className="flex flex-col md:flex-row items-center justify-center text-center md:text-left gap-3 p-6">
              <span className="w-12 h-12 shrink-0 rounded-2xl bg-sky-50 text-[#027cc1] flex items-center justify-center">
                {trustIcons[i % trustIcons.length]}
              </span>
              <p className="font-bold text-gray-900 leading-snug">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ SERVICE TABS ============ */}
      <section className="bg-white">
        <div className="py-4 bg-white/80 backdrop-blur-sm border-b border-gray-100 mt-10 px-4 flex justify-center">
          <div
            role="tablist"
            className="flex flex-wrap justify-center gap-2 p-2 bg-white border border-orange-500 rounded-2xl shadow-sm max-w-5xl w-full"
          >
            {serviceDetails.map((s, i) => (
              <button
                key={i}
                id={`service-tab-${i}`}
                role="tab"
                type="button"
                aria-selected={activeTab === i}
                aria-controls={`service-panel-${i}`}
                onClick={() => setActiveTab(i)}
                className={`px-4 py-2.5 rounded-xl font-semibold text-sm text-center transition-all ${
                  activeTab === i
                    ? "bg-[#027cc1] text-white shadow-md"
                    : "text-gray-600 hover:bg-sky-50 hover:text-[#027cc1]"
                }`}
              >
                {s.tab}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-16">
          {serviceDetails.map((s, i) => (
            <div
              key={i}
              id={`service-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`service-tab-${i}`}
              hidden={activeTab !== i}
              className="grid md:grid-cols-[1.2fr_1fr] gap-12 lg:gap-16 items-center"
            >
              <div className="relative">
                <div className="absolute -bottom-4 -right-4 w-full h-full rounded-[2rem] bg-gradient-to-br from-orange-400/30 to-sky-400/30" />
                <div className="relative w-full rounded-[2rem] overflow-hidden shadow-2xl bg-white">
                  <NextImage
                    src={s.image}
                    alt={s.alt}
                    width={800}
                    height={600}
                    sizes="(min-width: 768px) 55vw, 100vw"
                    className="w-full h-auto object-cover rounded-[2rem]"
                  />
                  <span className="absolute top-5 left-5 bg-white/90 backdrop-blur text-[#027cc1] font-extrabold text-lg w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-3xl md:text-4xl font-extrabold text-[#03304b] mb-5 leading-tight">
                  {s.title}
                </h2>
                <div className="w-16 h-1.5 rounded-full bg-orange-500 mb-6" />
                {(s.paras || []).map((p, pi) => (
                  <p key={pi} className="text-gray-600 text-lg leading-relaxed mb-4">{p}</p>
                ))}
                {s.list && (
                  <ul className="grid sm:grid-cols-2 gap-3 mt-2">
                    {s.list.map((item, li) => (
                      <li key={li} className="flex items-start gap-3 bg-sky-50/70 border border-sky-100 rounded-xl p-3 text-gray-700 font-medium">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-orange-500 text-white flex items-center justify-center mt-0.5">
                          <IconCheck className="w-3.5 h-3.5" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <MeetYourEngineer />

      <ReviewsSection />

      {/* ============ FAQ ============ */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-3 gap-12">
          <div className="lg:col-span-1 lg:sticky lg:top-24 self-start">
            <Eyebrow>{faqSection.eyebrow}</Eyebrow>
            <h2 className="text-3xl md:text-5xl font-extrabold text-[#03304b] leading-tight mb-4">{faqSection.title}</h2>
            <p className="text-gray-600 text-lg mb-6">{faqSection.subtitle}</p>
            <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 bg-[#027cc1] text-white font-bold px-6 py-3 rounded-xl hover:bg-[#02649a] transition-colors">
              <IconPhone /> {PHONE_DISPLAY}
            </a>
          </div>

          <div className="lg:col-span-2 space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div
                  key={i}
                  className={`rounded-2xl overflow-hidden transition-all duration-300 bg-white border-2 ${isOpen ? 'border-orange-500 shadow-lg shadow-orange-500/10' : 'border-transparent shadow-sm hover:shadow-md'}`}
                >
                  <button
                    onClick={() => setOpenIndex(openIndex === i ? -1 : i)}
                    className="w-full p-5 md:p-6 text-left font-bold flex justify-between items-center gap-4 text-gray-900"
                  >
                    <span className={isOpen ? 'text-orange-600' : ''}>{faq.q}</span>
                    <span className={`w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-white text-xl font-bold transition-transform duration-300 ${isOpen ? 'bg-orange-500 rotate-45' : 'bg-[#027cc1]'}`}>
                      +
                    </span>
                  </button>
                  <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="px-5 md:px-6 pb-6 text-gray-600 leading-relaxed">
                      {faq.a}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="rounded-3xl bg-sky-50 border border-sky-100 p-8 md:p-12 text-center">
            <Eyebrow>Related guide</Eyebrow>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#03304b] mb-4">
              Planning a dishwasher installation?
            </h2>
            <p className="text-gray-600 mb-6">
              Find out what affects the cost of having a dishwasher installed.
            </p>
            <Link
              href="/blogs/dishwasher-installation-cost"
              className="inline-flex items-center gap-2 font-bold text-orange-500 hover:text-orange-600"
            >
              Dishwasher installation cost <IconArrow />
            </Link>
          </div>
        </div>
      </section>

      {/* ============ BOOKING FORM ============ */}
      <section className="relative py-24 px-6 overflow-hidden bg-gradient-to-br from-[#021f33] via-[#02466f] to-[#027cc1]">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="relative max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-white text-center lg:text-left">
            <Eyebrow light>Quick booking</Eyebrow>
            <h2 className="text-4xl md:text-5xl font-extrabold leading-tight mb-5">Book a Dishwasher Fit</h2>
            <p className="text-sky-100 text-lg mb-8 max-w-lg mx-auto lg:mx-0">
              Fill in a few details and we will get back to you. Fixed price before we start, leak checked before we leave, open 7 days a week.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center justify-center gap-2 bg-white text-[#027cc1] font-bold px-6 py-3 rounded-xl hover:bg-orange-50 transition-colors">
                <IconPhone /> {PHONE_DISPLAY}
              </a>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 border-2 border-white/70 text-white font-bold px-6 py-3 rounded-xl hover:bg-white/10 transition-colors">
                <IconChat /> WhatsApp us
              </a>
            </div>
          </div>

          <form onSubmit={handleBook} className="bg-white rounded-3xl p-6 md:p-10 shadow-2xl space-y-5">
            <div>
              <label htmlFor="name" className="block text-sm font-bold text-gray-700 mb-2">Name</label>
              <input id="name" name="name" required value={form.name} onChange={handleChange} placeholder="Your full name" className={inputClass} />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-bold text-gray-700 mb-2">Phone number</label>
              <input id="phone" name="phone" type="tel" required value={form.phone} onChange={handleChange} placeholder="07xxx xxxxxx" className={inputClass} />
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="postcode" className="block text-sm font-bold text-gray-700 mb-2">Postcode</label>
                <input id="postcode" name="postcode" required value={form.postcode} onChange={handleChange} placeholder="WD18 6LB" className={inputClass} />
              </div>
              <div>
                <label htmlFor="make" className="block text-sm font-bold text-gray-700 mb-2">Dishwasher make/model (optional)</label>
                <input id="make" name="make" value={form.make} onChange={handleChange} placeholder="e.g. Bosch / Hotpoint" className={inputClass} />
              </div>
            </div>
            <div>
              <label htmlFor="day" className="block text-sm font-bold text-gray-700 mb-2">Preferred day</label>
              <select id="day" name="day" value={form.day} onChange={handleChange} className={inputClass}>
                {days.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 bg-orange-500 text-white px-7 py-4 rounded-xl font-bold shadow-lg shadow-orange-500/30 hover:bg-orange-600 hover:-translate-y-0.5 transition-all">
              Book a Dishwasher Fit <IconArrow />
            </button>
            <p className="text-center text-sm text-gray-500">We reply within working hours. No spam, no pressure.</p>
          </form>
        </div>
      </section>

      {/* ============ RELATED SERVICES ============ */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <Eyebrow>More from AR Heating</Eyebrow>
            <h2 className="text-3xl md:text-5xl font-extrabold text-[#03304b]">Related Services</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {relatedServices.map((r, i) => (
              <Link
                key={i}
                href={r.href}
                className="group relative block bg-white border border-gray-100 rounded-3xl p-8 shadow-xl shadow-sky-900/5 hover:-translate-y-2 hover:shadow-2xl hover:border-orange-200 transition-all duration-300"
              >
                <span className="w-16 h-16 rounded-2xl bg-sky-50 text-[#027cc1] flex items-center justify-center mb-6 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  {r.icon}
                </span>
                <h3 className="text-xl font-extrabold text-[#03304b] mb-3">{r.title}</h3>
                <p className="text-gray-600 leading-relaxed mb-6">{r.desc}</p>
                <span className="inline-flex items-center gap-2 font-bold text-orange-500 group-hover:gap-4 transition-all">
                  Learn more <IconArrow />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ QUOTE BANNER ============ */}
      <CtaBanner
        heading="Book Your Dishwasher Fit"
        text="Speak to a local engineer. Fixed prices, leak checked before we leave."
      />

      {/* ============ STICKY MOBILE BAR ============ */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-50 p-3 bg-white/95 backdrop-blur border-t border-gray-200 grid grid-cols-2 gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.12)]">
        <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center justify-center gap-2 bg-[#027cc1] text-white font-bold py-3 rounded-xl">
          <IconPhone /> Call Now
        </a>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-orange-500 text-white font-bold py-3 rounded-xl">
          <IconChat /> WhatsApp
        </a>
      </div>
    </div>
  );
}
