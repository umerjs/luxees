# Review Moderation Quick Reference Guide

> **When to read:** before moderating reviews in Admin
> **Read time:** 5-10 minutes

## Overview
Moderate customer reviews to maintain quality and community standards. All actions are logged and customers are notified via email.

## Operational Prerequisites

Before running moderation in staging/production, confirm:

- Frontend `VITE_*` env variables are configured in Vercel.
- Email/notification secrets used by Edge Functions are configured in Supabase secrets.
- Site URL and allowed origins are correctly set for notification links.

---

## Dashboard Layout

### Statistics Cards (Top Row)
1. **Pending Reviews** (Amber) - Reviews awaiting moderation
2. **Approved** (Green) - Total approved reviews
3. **Rejected** (Red) - Total rejected reviews
4. **Average Rating** - Overall product rating
5. **Featured** (Amber) - Highlighted reviews

### Status Tabs
- **All** - View all reviews regardless of status
- **Pending** - Reviews needing moderation (shows count badge)
- **Approved** - Published reviews
- **Rejected** - Declined reviews

---

## Moderating Single Reviews

### Approve a Review
1. Find review in Pending tab
2. Click dropdown menu (⋮) on review card
3. Select "Approve"
4. Review instantly published
5. Customer receives approval email

### Reject a Review
1. Find review in Pending tab
2. Click dropdown menu (⋮)
3. Select "Reject"
4. Enter rejection reason (optional but recommended)
5. Click "Reject" button
6. Customer receives rejection email with reason

### Feature a Review
1. Find approved review
2. Click dropdown menu (⋮)
3. Select "Feature"
4. Amber sparkles badge appears
5. Review highlighted on product page

---

## Bulk Moderation

### Approve Multiple Reviews
1. Check boxes next to reviews you want to approve
2. Bulk actions bar appears at top
3. Click "Bulk Actions" → "Approve Selected"
4. All selected reviews approved instantly
5. Each customer receives approval email

### Reject Multiple Reviews
1. Check boxes next to reviews you want to reject
2. Click "Bulk Actions" → "Reject Selected"
3. Enter rejection reason (applies to all)
4. Click "Reject"
5. Each customer receives rejection email

### Clear Selection
- Click "Clear" button in bulk actions bar
- Or uncheck individual reviews

---

## Review Information

### What You See
- **Product Name** - Which product was reviewed
- **Customer Name** - Reviewer's name (or "Anonymous")
- **Star Rating** - 1-5 stars with visual display
- **Review Text** - Customer's written feedback
- **Date** - When review was submitted
- **Status Badge** - Current moderation status

### Moderation Footer
After moderation, reviews show:
- Moderation date
- Rejection reason (if applicable)

---

## Best Practices

### When to Approve
✅ Honest, helpful feedback
✅ Constructive criticism
✅ Detailed product experience
✅ Follows community guidelines
✅ No spam or promotional content

### When to Reject
❌ Spam or promotional content
❌ Offensive language
❌ Personal attacks
❌ Fake or fraudulent reviews
❌ Off-topic content
❌ Duplicate reviews

### Rejection Reasons (Examples)
- "Contains promotional content"
- "Violates community guidelines"
- "Duplicate review"
- "Not related to product"
- "Inappropriate language"

### Featuring Reviews
⭐ Highlight exceptionally helpful reviews
⭐ Showcase detailed product experiences
⭐ Feature reviews with photos (when available)
⭐ Balance across different products
⭐ Update featured reviews regularly

---

## Email Notifications

### Approval Email
Customers receive:
- Congratulatory message
- Their review text and rating
- Link to view product
- Thank you message

### Rejection Email
Customers receive:
- Polite explanation
- Rejection reason (if provided)
- Invitation to submit new review
- Link to product page

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Search reviews | `/` |
| Clear search | `Esc` |
| Select all | `Ctrl+A` (when focused) |

---

## Tips & Tricks

### Efficient Workflow
1. Start with Pending tab each day
2. Use bulk actions for obvious approvals
3. Review questionable ones individually
4. Always provide rejection reasons
5. Feature 1-2 reviews per product

### Quality Control
- Read full review text, not just rating
- Check for consistency with product
- Look for helpful details
- Consider customer's purchase history
- Balance positive and critical reviews

### Response Time
- Aim to moderate within 24 hours
- Prioritize high-traffic products
- Check pending count daily
- Set up notifications for new reviews

---

## Troubleshooting

### Review not appearing after approval
- Refresh the page
- Check Approved tab
- Verify status in database

### Email not received
- Check spam folder
- Verify customer email in system
- Check Edge Function logs

### Can't approve/reject
- Verify admin permissions
- Check internet connection
- Try refreshing page

### Bulk action failed
- Reduce selection size
- Try individual actions
- Check browser console

---

## Audit Trail

All moderation actions are logged:
- Who performed the action
- When it was performed
- What action was taken
- Previous and new status
- Rejection reason (if applicable)

Access audit logs through database or future admin panel.

---

## Support

For technical issues or questions:
- Check documentation in `/docs` folder
- Review Edge Function logs
- Contact development team
- Check Supabase dashboard

---

## Quick Stats

View at a glance:
- Total reviews pending moderation
- Approval rate
- Average rating across all products
- Featured review count
- Daily moderation activity

---

**Remember**: Quality moderation builds trust with customers and improves the shopping experience for everyone!
