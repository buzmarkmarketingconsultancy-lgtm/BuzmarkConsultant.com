# Finish the KPI / CEO / Staff dashboards

## Goal
Complete and verify the KPI work started last time so the CEO, admins and staff can view and edit monthly KPIs.

## Steps
1. Clear remaining errors: confirm the staff page and the staff-assignments screen are recognised (route tree regenerated, imports resolve), fix any type errors in kpi.tsx, staff.tsx, AssignmentsPanel.tsx, use-auth.ts.
2. Wire the Assignments panel into the admin console (tab) if not already present, and add a KPI dashboard link for CEO/admin in the avatar menu.
3. Check the KPI dashboard covers all five areas: Sales (leads, qualified leads, meetings, proposals, wins, win rate, pipeline value), Revenue (monthly, by service, gross margin, recurring, outstanding invoices), Clients (new, active, repeat, retainers, satisfaction, referrals), Marketing (visitors, website leads, social reach, engagement, inbound enquiries, search visibility), Delivery (completed, delayed, issues, on-time %, profitability by project). Add any missing fields; auto-fill from orders/bookings where possible, manual entry for the rest.
4. Confirm edit permissions: CEO, admin and staff can save KPI values; clients cannot.
5. Test in the browser: sign in as the admin account, open KPI dashboard, enter and save a month, open staff page and admin assignments.
6. Tidy roadmap: mark completed old items, add KPI items.

## Technical details
- Verify kpi table RLS allows ceo/admin/staff (has_role) and grants exist; patch with a migration only if missing.
- Win rate and on-time % computed from entered counts.
