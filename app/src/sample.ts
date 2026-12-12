// The food bank's invented sample files, built into the page so it opens with something to look at.
import pallets from '../../data/organisers/p1_inventory_on_hand.csv?raw'
import partners from '../../data/organisers/shared_partners.csv?raw'
import calendar from '../../data/organisers/shared_distribution_calendar.csv?raw'
import deliveries from '../../data/organisers/p3_delivery_sheets.csv?raw'
import extra from '../../data/sample/extra_food_partners.csv?raw'

export const SAMPLE = {
  pallets: { name: 'p1_inventory_on_hand.csv', text: pallets },
  partners: { name: 'shared_partners.csv', text: partners },
  calendar: { name: 'shared_distribution_calendar.csv', text: calendar },
  deliveries: { name: 'p3_delivery_sheets.csv', text: deliveries },
  extra: { name: 'extra_food_partners.csv', text: extra },
}
