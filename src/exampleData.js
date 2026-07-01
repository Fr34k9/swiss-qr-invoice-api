// Canonical example payload used to prefill the demo form and to generate
// the curl examples shown on the landing page. Keep this in sync with README.md.
export const exampleData = {
  creditor: {
    account: "CH44 3199 9123 0008 8901 2",
    name: "SwissQRBill",
    address: "Musterstrasse",
    buildingNumber: 7,
    zip: 1234,
    city: "Musterstadt",
    country: "CH"
  },
  debtor: {
    name: "Peter Muster",
    address: "Musterstrasse",
    buildingNumber: 1,
    zip: 1234,
    city: "Musterstadt",
    country: "CH"
  },
  currency: "CHF",
  amount: 1994.75,
  reference: "21 00000 00003 13947 14300 09017",
  additionalInformation: "Invoice 10978 / Order 3957",
  message: "",
  av1: "",
  av2: ""
};

export const exampleOptions = {
  language: "EN",
  outlines: true,
  scissors: true,
  separate: false
};
