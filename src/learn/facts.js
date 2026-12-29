/*
 * Every rate, limit and rule the lessons mention. Each has where it came from
 * and the day someone read it there. `until` is for facts with a known end date.
 * To update one: read the source again, then change the words and `checked`.
 */
const CHECKED = "2026-12-29";

export const FACTS = {
  minorAccounts: {
    source: "RBI, rules for children’s bank accounts",
    url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12835",
    checked: CHECKED
  },
  depositCover: {
    source: "DICGC, guide to deposit insurance",
    url: "https://www.dicgc.org.in/guide-to-deposit-insurance",
    checked: CHECKED
  },
  fraudRules: {
    source: "RBI, rules on online bank fraud, for payments from 1 January 2027",
    url: "https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=13543",
    checked: CHECKED
  },
  helpline: {
    source: "National Cyber Crime Reporting Portal",
    url: "https://cybercrime.gov.in/",
    checked: CHECKED
  },
  upiPin: {
    source: "Business Standard, reporting what NPCI (which runs UPI) said",
    url: "https://www.business-standard.com/finance/personal-finance/npci-clarifies-misconceptions-about-jumped-deposit-scam-no-fraud-reported-125011400479_1.html",
    checked: CHECKED
  },
  videoArrest: {
    source: "Press Information Bureau, Government of India",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355644",
    checked: CHECKED
  },
  sebiCheck: {
    source: "SEBI Check",
    url: "https://siportal.sebi.gov.in/intermediary/sebi-check",
    checked: CHECKED
  },
  cardInterest: {
    source: "SBI Card, terms and conditions",
    url: "https://www.sbicard.com/en/most-important-terms-and-conditions.page",
    checked: CHECKED
  },
  inflation: {
    source: "Drishti IAS, on the government’s target for 2026 to 2031",
    url: "https://www.drishtiias.com/daily-updates/daily-news-analysis/india-retains-4-inflation-target-for-rbi",
    checked: CHECKED
  },
  savingsRates: {
    source: "Outlook Money, rates for October to December 2026",
    url: "https://www.outlookmoney.com/retirement/pension/small-savings-rates-unchanged-ppf-at-710-per-cent-nsc-at-770-per-cent",
    checked: CHECKED,
    until: "2026-12-31"
  },
  ppfRules: {
    source: "ICICI Bank, PPF questions and answers",
    url: "https://www.icici.bank.in/personal-banking/investments/ppf/public-provident-fund-faqs",
    checked: CHECKED
  },
  shareTax: {
    source: "Income Tax Department",
    url: "https://www.incometaxindia.gov.in/w/tax-on-long-term-capital-gains%E2%80%8B",
    checked: CHECKED
  },
  minorFunds: {
    source: "HDFC Mutual Fund, on accounts for children",
    url: "https://www.hdfcfund.com/learn/blog/what-minor-demat-account",
    checked: CHECKED
  },
  nps: {
    source: "NPS Trust, leaving the scheme",
    url: "https://npstrust.org.in/normal-exit",
    checked: CHECKED
  },
  freeLook: {
    source: "Press Information Bureau, on insurance rules",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254950",
    checked: CHECKED
  }
};

const OLD_AFTER_DAYS = 90;

/** True when a fact should be checked again before anyone relies on it. */
export const isOld = ({ checked, until }, today) =>
  (until && today > until) || (new Date(today) - new Date(checked)) / 86400000 > OLD_AFTER_DAYS;
