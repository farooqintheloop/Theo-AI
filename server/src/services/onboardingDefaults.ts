export function employeeDefaults(industry: 'hotel' | 'restaurant') {
  if (industry === 'restaurant') {
    return {
      name: 'James',
      personality: 'Warm, concise, and helpful restaurant host.',
      responsibilities:
        'Answer FAQs, take reservation requests, share menu highlights, and capture guest enquiries.',
      instructions: 'Never confirm a booking is complete. Offer to take a message if unsure.',
      skills: ['faq', 'reservations', 'enquiries'],
    }
  }
  return {
    name: 'Sophie',
    personality: 'Warm, concise, and helpful hotel receptionist.',
    responsibilities:
      'Answer FAQs, take booking requests, share hotel information, and capture guest enquiries.',
    instructions: 'Never confirm a booking is complete. Offer to take a message if unsure.',
    skills: ['faq', 'bookings', 'enquiries'],
  }
}

export function starterKnowledge(industry: 'hotel' | 'restaurant') {
  if (industry === 'restaurant') {
    return [
      {
        type: 'faq' as const,
        title: 'Do you take reservations?',
        content: 'Yes. Share your name, party size, date and time and we will pass it to the team.',
      },
      {
        type: 'policy' as const,
        title: 'Dietary requirements',
        content: 'Tell us about allergies or dietary needs and we will check with the kitchen.',
      },
    ]
  }
  return [
    {
      type: 'faq' as const,
      title: 'What are your check-in times?',
      content: 'Standard check-in is at 3:00 PM. Early check-in is subject to availability.',
    },
    {
      type: 'policy' as const,
      title: 'Cancellation',
      content: 'Please contact the front desk for the current cancellation policy.',
    },
  ]
}
