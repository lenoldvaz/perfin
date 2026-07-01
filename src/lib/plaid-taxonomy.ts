// Generated from Plaid's public personal_finance_category taxonomy
// (https://plaid.com/documents/pfc-taxonomy-all.csv), PFC v2.
export interface PlaidCategoryNode {
  plaidPrimary: string;
  name: string;
  color: string;
  children: { plaidDetailed: string; name: string }[];
}

export const PLAID_CATEGORY_TAXONOMY: PlaidCategoryNode[] = [
  {
    "plaidPrimary": "BANK_FEES",
    "name": "Bank Fees",
    "color": "#F59E0B",
    "children": [
      {
        "plaidDetailed": "BANK_FEES_ATM_FEES",
        "name": "ATM Fees"
      },
      {
        "plaidDetailed": "BANK_FEES_INSUFFICIENT_FUNDS",
        "name": "Insufficient Funds"
      },
      {
        "plaidDetailed": "BANK_FEES_INTEREST_CHARGE",
        "name": "Interest Charge"
      },
      {
        "plaidDetailed": "BANK_FEES_FOREIGN_TRANSACTION_FEES",
        "name": "Foreign Transaction Fees"
      },
      {
        "plaidDetailed": "BANK_FEES_OVERDRAFT_FEES",
        "name": "Overdraft Fees"
      },
      {
        "plaidDetailed": "BANK_FEES_LATE_FEES",
        "name": "Late Fees"
      },
      {
        "plaidDetailed": "BANK_FEES_CASH_ADVANCE",
        "name": "Cash Advance"
      },
      {
        "plaidDetailed": "BANK_FEES_OTHER_BANK_FEES",
        "name": "Other Bank Fees"
      }
    ]
  },
  {
    "plaidPrimary": "ENTERTAINMENT",
    "name": "Entertainment",
    "color": "#8B5CF6",
    "children": [
      {
        "plaidDetailed": "ENTERTAINMENT_CASINOS_AND_GAMBLING",
        "name": "Casinos And Gambling"
      },
      {
        "plaidDetailed": "ENTERTAINMENT_MUSIC_AND_AUDIO",
        "name": "Music And Audio"
      },
      {
        "plaidDetailed": "ENTERTAINMENT_SPORTING_EVENTS_AMUSEMENT_PARKS_AND_MUSEUMS",
        "name": "Sporting Events Amusement Parks And Museums"
      },
      {
        "plaidDetailed": "ENTERTAINMENT_TV_AND_MOVIES",
        "name": "TV And Movies"
      },
      {
        "plaidDetailed": "ENTERTAINMENT_VIDEO_GAMES",
        "name": "Video Games"
      },
      {
        "plaidDetailed": "ENTERTAINMENT_OTHER_ENTERTAINMENT",
        "name": "Other Entertainment"
      }
    ]
  },
  {
    "plaidPrimary": "FOOD_AND_DRINK",
    "name": "Food And Drink",
    "color": "#3B82F6",
    "children": [
      {
        "plaidDetailed": "FOOD_AND_DRINK_BEER_WINE_AND_LIQUOR",
        "name": "Beer Wine And Liquor"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_COFFEE",
        "name": "Coffee"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_FAST_FOOD",
        "name": "Fast Food"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_GROCERIES",
        "name": "Groceries"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_RESTAURANT",
        "name": "Restaurant"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_VENDING_MACHINES",
        "name": "Vending Machines"
      },
      {
        "plaidDetailed": "FOOD_AND_DRINK_OTHER_FOOD_AND_DRINK",
        "name": "Other Food And Drink"
      }
    ]
  },
  {
    "plaidPrimary": "GENERAL_MERCHANDISE",
    "name": "General Merchandise",
    "color": "#00c8a0",
    "children": [
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_BOOKSTORES_AND_NEWSSTANDS",
        "name": "Bookstores And Newsstands"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_CLOTHING_AND_ACCESSORIES",
        "name": "Clothing And Accessories"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_CONVENIENCE_STORES",
        "name": "Convenience Stores"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_DEPARTMENT_STORES",
        "name": "Department Stores"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_DISCOUNT_STORES",
        "name": "Discount Stores"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_ELECTRONICS",
        "name": "Electronics"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_GIFTS_AND_NOVELTIES",
        "name": "Gifts And Novelties"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_OFFICE_SUPPLIES",
        "name": "Office Supplies"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_ONLINE_MARKETPLACES",
        "name": "Online Marketplaces"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_PET_SUPPLIES",
        "name": "Pet Supplies"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_SPORTING_GOODS",
        "name": "Sporting Goods"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_SUPERSTORES",
        "name": "Superstores"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_TOBACCO_AND_VAPE",
        "name": "Tobacco And Vape"
      },
      {
        "plaidDetailed": "GENERAL_MERCHANDISE_OTHER_GENERAL_MERCHANDISE",
        "name": "Other General Merchandise"
      }
    ]
  },
  {
    "plaidPrimary": "GENERAL_SERVICES",
    "name": "General Services",
    "color": "#EC4899",
    "children": [
      {
        "plaidDetailed": "GENERAL_SERVICES_ACCOUNTING_AND_FINANCIAL_PLANNING",
        "name": "Accounting And Financial Planning"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_AUTOMOTIVE",
        "name": "Automotive"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_CHILDCARE",
        "name": "Childcare"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_CONSULTING_AND_LEGAL",
        "name": "Consulting And Legal"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_EDUCATION",
        "name": "Education"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_INSURANCE",
        "name": "Insurance"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_POSTAGE_AND_SHIPPING",
        "name": "Postage And Shipping"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_STORAGE",
        "name": "Storage"
      },
      {
        "plaidDetailed": "GENERAL_SERVICES_OTHER_GENERAL_SERVICES",
        "name": "Other General Services"
      }
    ]
  },
  {
    "plaidPrimary": "GOVERNMENT_AND_NON_PROFIT",
    "name": "Government And Non Profit",
    "color": "#EF4444",
    "children": [
      {
        "plaidDetailed": "GOVERNMENT_AND_NON_PROFIT_DONATIONS",
        "name": "Donations"
      },
      {
        "plaidDetailed": "GOVERNMENT_AND_NON_PROFIT_GOVERNMENT_DEPARTMENTS_AND_AGENCIES",
        "name": "Government Departments And Agencies"
      },
      {
        "plaidDetailed": "GOVERNMENT_AND_NON_PROFIT_TAX_PAYMENT",
        "name": "Tax Payment"
      },
      {
        "plaidDetailed": "GOVERNMENT_AND_NON_PROFIT_OTHER_GOVERNMENT_AND_NON_PROFIT",
        "name": "Other Government And Non Profit"
      }
    ]
  },
  {
    "plaidPrimary": "HOME_IMPROVEMENT",
    "name": "Home Improvement",
    "color": "#F97316",
    "children": [
      {
        "plaidDetailed": "HOME_IMPROVEMENT_FURNITURE",
        "name": "Furniture"
      },
      {
        "plaidDetailed": "HOME_IMPROVEMENT_HARDWARE",
        "name": "Hardware"
      },
      {
        "plaidDetailed": "HOME_IMPROVEMENT_REPAIR_AND_MAINTENANCE",
        "name": "Repair And Maintenance"
      },
      {
        "plaidDetailed": "HOME_IMPROVEMENT_SECURITY",
        "name": "Security"
      },
      {
        "plaidDetailed": "HOME_IMPROVEMENT_OTHER_HOME_IMPROVEMENT",
        "name": "Other Home Improvement"
      }
    ]
  },
  {
    "plaidPrimary": "INCOME",
    "name": "Income",
    "color": "#14B8A6",
    "children": [
      {
        "plaidDetailed": "INCOME_CHILD_SUPPORT",
        "name": "Child Support"
      },
      {
        "plaidDetailed": "INCOME_CONTRACTOR",
        "name": "Contractor"
      },
      {
        "plaidDetailed": "INCOME_DIVIDENDS",
        "name": "Dividends"
      },
      {
        "plaidDetailed": "INCOME_GIG_ECONOMY",
        "name": "Gig Economy"
      },
      {
        "plaidDetailed": "INCOME_INTEREST_EARNED",
        "name": "Interest Earned"
      },
      {
        "plaidDetailed": "INCOME_LONG_TERM_DISABILITY",
        "name": "Long Term Disability"
      },
      {
        "plaidDetailed": "INCOME_MILITARY",
        "name": "Military"
      },
      {
        "plaidDetailed": "INCOME_RENTAL",
        "name": "Rental"
      },
      {
        "plaidDetailed": "INCOME_RETIREMENT_PENSION",
        "name": "Retirement Pension"
      },
      {
        "plaidDetailed": "INCOME_SALARY",
        "name": "Salary"
      },
      {
        "plaidDetailed": "INCOME_TAX_REFUND",
        "name": "Tax Refund"
      },
      {
        "plaidDetailed": "INCOME_UNEMPLOYMENT",
        "name": "Unemployment"
      },
      {
        "plaidDetailed": "INCOME_OTHER",
        "name": "Other"
      }
    ]
  },
  {
    "plaidPrimary": "LOAN_DISBURSEMENTS",
    "name": "Loan Disbursements",
    "color": "#84CC16",
    "children": [
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_AUTO",
        "name": "Auto"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_CASH_ADVANCES",
        "name": "Cash Advances"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_EWA",
        "name": "Ewa"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_MORTGAGE",
        "name": "Mortgage"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_PERSONAL",
        "name": "Personal"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_STUDENT",
        "name": "Student"
      },
      {
        "plaidDetailed": "LOAN_DISBURSEMENTS_OTHER_DISBURSEMENT",
        "name": "Other Disbursement"
      }
    ]
  },
  {
    "plaidPrimary": "LOAN_PAYMENTS",
    "name": "Loan Payments",
    "color": "#6B7280",
    "children": [
      {
        "plaidDetailed": "LOAN_PAYMENTS_BNPL",
        "name": "Bnpl"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_CAR_PAYMENT",
        "name": "Car Payment"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_CASH_ADVANCES",
        "name": "Cash Advances"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT",
        "name": "Credit Card Payment"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_EWA",
        "name": "Ewa"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_MORTGAGE_PAYMENT",
        "name": "Mortgage Payment"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_PERSONAL_LOAN_PAYMENT",
        "name": "Personal Loan Payment"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_STUDENT_LOAN_PAYMENT",
        "name": "Student Loan Payment"
      },
      {
        "plaidDetailed": "LOAN_PAYMENTS_OTHER_PAYMENT",
        "name": "Other Payment"
      }
    ]
  },
  {
    "plaidPrimary": "MEDICAL",
    "name": "Medical",
    "color": "#A78BFA",
    "children": [
      {
        "plaidDetailed": "MEDICAL_DENTAL_CARE",
        "name": "Dental Care"
      },
      {
        "plaidDetailed": "MEDICAL_EYE_CARE",
        "name": "Eye Care"
      },
      {
        "plaidDetailed": "MEDICAL_NURSING_CARE",
        "name": "Nursing Care"
      },
      {
        "plaidDetailed": "MEDICAL_PHARMACIES_AND_SUPPLEMENTS",
        "name": "Pharmacies And Supplements"
      },
      {
        "plaidDetailed": "MEDICAL_PRIMARY_CARE",
        "name": "Primary Care"
      },
      {
        "plaidDetailed": "MEDICAL_VETERINARY_SERVICES",
        "name": "Veterinary Services"
      },
      {
        "plaidDetailed": "MEDICAL_OTHER_MEDICAL",
        "name": "Other Medical"
      }
    ]
  },
  {
    "plaidPrimary": "OTHER",
    "name": "Other",
    "color": "#FB923C",
    "children": [
      {
        "plaidDetailed": "OTHER_OTHER",
        "name": "Other"
      }
    ]
  },
  {
    "plaidPrimary": "PERSONAL_CARE",
    "name": "Personal Care",
    "color": "#22C55E",
    "children": [
      {
        "plaidDetailed": "PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS",
        "name": "Gyms And Fitness Centers"
      },
      {
        "plaidDetailed": "PERSONAL_CARE_HAIR_AND_BEAUTY",
        "name": "Hair And Beauty"
      },
      {
        "plaidDetailed": "PERSONAL_CARE_LAUNDRY_AND_DRY_CLEANING",
        "name": "Laundry And Dry Cleaning"
      },
      {
        "plaidDetailed": "PERSONAL_CARE_OTHER_PERSONAL_CARE",
        "name": "Other Personal Care"
      }
    ]
  },
  {
    "plaidPrimary": "RENT_AND_UTILITIES",
    "name": "Rent And Utilities",
    "color": "#0EA5E9",
    "children": [
      {
        "plaidDetailed": "RENT_AND_UTILITIES_GAS_AND_ELECTRICITY",
        "name": "Gas And Electricity"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_INTERNET_AND_CABLE",
        "name": "Internet And Cable"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_RENT",
        "name": "Rent"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT",
        "name": "Sewage And Waste Management"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_TELEPHONE",
        "name": "Telephone"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_WATER",
        "name": "Water"
      },
      {
        "plaidDetailed": "RENT_AND_UTILITIES_OTHER_UTILITIES",
        "name": "Other Utilities"
      }
    ]
  },
  {
    "plaidPrimary": "TRANSFER_IN",
    "name": "Transfer In",
    "color": "#D946EF",
    "children": [
      {
        "plaidDetailed": "TRANSFER_IN_ACCOUNT_TRANSFER",
        "name": "Account Transfer"
      },
      {
        "plaidDetailed": "TRANSFER_IN_DEPOSIT",
        "name": "Deposit"
      },
      {
        "plaidDetailed": "TRANSFER_IN_INVESTMENT_AND_RETIREMENT_FUNDS",
        "name": "Investment And Retirement Funds"
      },
      {
        "plaidDetailed": "TRANSFER_IN_SAVINGS",
        "name": "Savings"
      },
      {
        "plaidDetailed": "TRANSFER_IN_TRANSFER_IN_FROM_APPS",
        "name": "Transfer In From Apps"
      },
      {
        "plaidDetailed": "TRANSFER_IN_WIRE",
        "name": "Wire"
      },
      {
        "plaidDetailed": "TRANSFER_IN_OTHER_TRANSFER_IN",
        "name": "Other Transfer In"
      }
    ]
  },
  {
    "plaidPrimary": "TRANSFER_OUT",
    "name": "Transfer Out",
    "color": "#F43F5E",
    "children": [
      {
        "plaidDetailed": "TRANSFER_OUT_ACCOUNT_TRANSFER",
        "name": "Account Transfer"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_CRYPTO",
        "name": "Crypto"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_INVESTMENT_AND_RETIREMENT_FUNDS",
        "name": "Investment And Retirement Funds"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_SAVINGS",
        "name": "Savings"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_TRANSFER_OUT_FROM_APPS",
        "name": "Transfer Out From Apps"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_WIRE",
        "name": "Wire"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_WITHDRAWAL",
        "name": "Withdrawal"
      },
      {
        "plaidDetailed": "TRANSFER_OUT_OTHER_TRANSFER_OUT",
        "name": "Other Transfer Out"
      }
    ]
  },
  {
    "plaidPrimary": "TRANSPORTATION",
    "name": "Transportation",
    "color": "#EAB308",
    "children": [
      {
        "plaidDetailed": "TRANSPORTATION_BIKES_AND_SCOOTERS",
        "name": "Bikes And Scooters"
      },
      {
        "plaidDetailed": "TRANSPORTATION_GAS",
        "name": "Gas"
      },
      {
        "plaidDetailed": "TRANSPORTATION_PARKING",
        "name": "Parking"
      },
      {
        "plaidDetailed": "TRANSPORTATION_PUBLIC_TRANSIT",
        "name": "Public Transit"
      },
      {
        "plaidDetailed": "TRANSPORTATION_TAXIS_AND_RIDE_SHARES",
        "name": "Taxis And Ride Shares"
      },
      {
        "plaidDetailed": "TRANSPORTATION_TOLLS",
        "name": "Tolls"
      },
      {
        "plaidDetailed": "TRANSPORTATION_OTHER_TRANSPORTATION",
        "name": "Other Transportation"
      }
    ]
  },
  {
    "plaidPrimary": "TRAVEL",
    "name": "Travel",
    "color": "#64748B",
    "children": [
      {
        "plaidDetailed": "TRAVEL_FLIGHTS",
        "name": "Flights"
      },
      {
        "plaidDetailed": "TRAVEL_LODGING",
        "name": "Lodging"
      },
      {
        "plaidDetailed": "TRAVEL_RENTAL_CARS",
        "name": "Rental Cars"
      },
      {
        "plaidDetailed": "TRAVEL_OTHER_TRAVEL",
        "name": "Other Travel"
      }
    ]
  }
];
