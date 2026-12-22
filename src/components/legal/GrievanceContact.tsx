import { GRIEVANCE_OFFICER, SUPPORT_EMAIL } from '@/lib/legal';

/** Who to write to about privacy, your data or a complaint. The same on every page that shows it. */
const GrievanceContact = () => (
  <>
    <p><strong>Grievance Officer:</strong> {GRIEVANCE_OFFICER}, FinSage</p>
    <p>
      <strong>Email:</strong>{' '}
      {SUPPORT_EMAIL ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : 'being set up. It will be shown here as soon as it is ready.'}
    </p>
  </>
);

export default GrievanceContact;
