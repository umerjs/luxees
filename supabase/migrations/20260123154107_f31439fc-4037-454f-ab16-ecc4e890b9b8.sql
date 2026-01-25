-- Create email_campaigns table to track sent campaigns
CREATE TABLE public.email_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  template_id UUID REFERENCES public.email_templates(id) ON DELETE SET NULL,
  recipient_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'completed', 'failed')),
  sent_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;

-- Only admins can manage email campaigns
CREATE POLICY "Admins can manage email campaigns"
  ON public.email_campaigns
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create index for faster queries
CREATE INDEX idx_email_campaigns_created_at ON public.email_campaigns(created_at DESC);
CREATE INDEX idx_email_campaigns_status ON public.email_campaigns(status);

-- Seed default email templates if they don't exist
INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Welcome Email', 'Welcome to Luxee Store, {{userName}}!', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">Welcome, {{userName}}!</h2><p style="color: #4a4a5a; line-height: 1.7;">Thank you for joining the Luxee family. We''re thrilled to have you with us.</p><p style="color: #4a4a5a; line-height: 1.7;">As a valued member, you''ll be the first to know about our exclusive collections, special offers, and style inspirations.</p><div style="text-align: center; margin: 30px 0;"><a href="https://luxee-store.vercel.app/products" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px;">Start Shopping</a></div></div><div style="padding: 20px; text-align: center; background: #f8f6f3; color: #6a6a7a; font-size: 12px;">© {{year}} Luxee Store. All rights reserved.</div></div>', 'transactional')
ON CONFLICT DO NOTHING;

INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Order Confirmation', 'Order Confirmed - #{{orderNumber}}', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">Thank you for your order, {{userName}}!</h2><p style="color: #4a4a5a;">Your order <strong>#{{orderNumber}}</strong> has been confirmed.</p><div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37;"><table style="width: 100%;">{{itemsList}}</table><hr style="border: none; border-top: 1px solid #e8e4de; margin: 15px 0;"><p style="text-align: right; font-size: 18px; margin: 0;"><strong>Total: {{orderAmount}}</strong></p></div><p style="color: #4a4a5a;">We''ll send you another email when your order ships.</p></div><div style="padding: 20px; text-align: center; background: #f8f6f3; color: #6a6a7a; font-size: 12px;">© {{year}} Luxee Store. All rights reserved.</div></div>', 'transactional')
ON CONFLICT DO NOTHING;

INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Order Shipped', 'Your Order Has Shipped! - #{{orderNumber}}', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">Great news, {{userName}}!</h2><p style="color: #4a4a5a;">Your order <strong>#{{orderNumber}}</strong> is on its way.</p><div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37;"><p style="margin: 0;"><strong>Tracking Number:</strong> {{trackingNumber}}</p></div><div style="text-align: center; margin: 30px 0;"><a href="{{trackingUrl}}" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px;">Track Your Order</a></div></div><div style="padding: 20px; text-align: center; background: #f8f6f3; color: #6a6a7a; font-size: 12px;">© {{year}} Luxee Store. All rights reserved.</div></div>', 'transactional')
ON CONFLICT DO NOTHING;

INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Order Delivered', 'Your Order Has Been Delivered! - #{{orderNumber}}', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">Your order has arrived, {{userName}}!</h2><p style="color: #4a4a5a;">Order <strong>#{{orderNumber}}</strong> has been delivered.</p><p style="color: #4a4a5a;">We hope you love your new items! If you have any questions or concerns, please don''t hesitate to contact us.</p><div style="text-align: center; margin: 30px 0;"><a href="https://luxee-store.vercel.app/products/{{orderId}}" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px;">Leave a Review</a></div></div><div style="padding: 20px; text-align: center; background: #f8f6f3; color: #6a6a7a; font-size: 12px;">© {{year}} Luxee Store. All rights reserved.</div></div>', 'transactional')
ON CONFLICT DO NOTHING;

INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Job Application Received', 'New Job Application: {{jobTitle}}', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE ADMIN</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">New Job Application</h2><div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37;"><p><strong>Position:</strong> {{jobTitle}}</p><p><strong>Applicant:</strong> {{applicantName}}</p><p><strong>Email:</strong> {{applicantEmail}}</p><p><strong>Application ID:</strong> {{applicationId}}</p></div><div style="text-align: center; margin: 30px 0;"><a href="https://luxee-store.vercel.app/admin/job-applications" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px;">View Application</a></div></div></div>', 'notification')
ON CONFLICT DO NOTHING;

INSERT INTO public.email_templates (name, subject, body, category) VALUES
  ('Admin Order Notification', 'New Order Received - #{{orderNumber}}', '<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;"><div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px; text-align: center;"><h1 style="color: #d4af37; margin: 0; letter-spacing: 2px;">LUXEE ADMIN</h1></div><div style="padding: 40px; background: #fff;"><h2 style="color: #1a1a2e;">New Order Received!</h2><div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37;"><p><strong>Order Number:</strong> #{{orderNumber}}</p><p><strong>Amount:</strong> {{orderAmount}}</p><p><strong>Customer:</strong> {{customerEmail}}</p></div><div style="text-align: center; margin: 30px 0;"><a href="https://luxee-store.vercel.app/admin/orders" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px;">View Order</a></div></div></div>', 'notification')
ON CONFLICT DO NOTHING;