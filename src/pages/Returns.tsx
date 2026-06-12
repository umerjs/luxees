import { useState, useMemo } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Card } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/shared/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  PackageCheck,
  RotateCcw,
  Clock,
  CheckCircle2,
  ArrowRight,
  Package,
  Truck,
  RefreshCw,
  Shield,
  MessageSquare,
  ChevronRight,
  FileText,
  AlertCircle,
  Gift,
  CreditCard,
  HelpCircle,
  ArrowLeft,
  Search,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { useReturns } from "@/features/orders/hooks/useReturns";
import { Checkbox } from "@/shared/ui/checkbox";

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  size?: string;
  color?: string;
  price: number;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  created_at: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  shipping_cost: number;
  order_items: OrderItem[];
}

const Returns = () => {
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const { loading, findOrderByCredentials, submitReturnRequest } = useReturns();

  const [loginData, setLoginData] = useState({
    orderNumber: "",
    email: "",
  });

  const [returnDetails, setReturnDetails] = useState({
    reason: "",
    description: "",
  });

  const [foundOrder, setFoundOrder] = useState<Order | null>(null);
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>(
    {},
  );

  const handleValidateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const order = await findOrderByCredentials(
        loginData.orderNumber,
        loginData.email,
      );
      if (order) {
        setFoundOrder(order as unknown as Order);
        setFormStep(2);
      }
    } catch {
      toast.error(
        "Failed to validate order. Please check your details and try again.",
      );
    }
  };

  const toggleItemSelection = (itemId: string, maxQty: number) => {
    setSelectedItems((prev) => {
      const newSelected = { ...prev };
      if (newSelected[itemId]) {
        delete newSelected[itemId];
      } else {
        newSelected[itemId] = 1;
      }
      return newSelected;
    });
  };

  const updateItemQty = (itemId: string, qty: number, maxQty: number) => {
    if (qty < 1 || qty > maxQty) return;
    setSelectedItems((prev) => ({ ...prev, [itemId]: qty }));
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();

    const items = Object.entries(selectedItems).map(([id, qty]) => ({
      order_item_id: id,
      quantity: qty,
    }));

    if (items.length === 0) {
      toast.error("Please select at least one item to return");
      return;
    }

    if (!returnDetails.reason) {
      toast.error("Please select a reason for return");
      return;
    }

    const success = await submitReturnRequest({
      orderNumber: loginData.orderNumber,
      email: loginData.email,
      reason: returnDetails.reason,
      description: returnDetails.description,
      items,
    });

    if (success) {
      setReturnDialogOpen(false);
      setFormStep(1);
      setLoginData({ orderNumber: "", email: "" });
      setReturnDetails({ reason: "", description: "" });
      setFoundOrder(null);
      setSelectedItems({});
    }
  };

  const resetDialog = () => {
    setFormStep(1);
    setFoundOrder(null);
    setSelectedItems({});
  };

  const steps = [
    {
      icon: FileText,
      title: "Submit Request",
      description:
        "Fill out the return form with your order details and reason for return.",
      color: "from-sky-500/20 to-cyan-500/20",
      iconColor: "text-sky-500",
    },
    {
      icon: Package,
      title: "Pack Items",
      description: "Place items in original packaging with all tags attached.",
      color: "from-amber-500/20 to-yellow-400/20",
      iconColor: "text-amber-600",
    },
    {
      icon: Truck,
      title: "Ship Back",
      description:
        "Use the prepaid label we email you. Drop off at any carrier location.",
      color: "from-orange-500/20 to-amber-500/20",
      iconColor: "text-orange-500",
    },
    {
      icon: CreditCard,
      title: "Get Refund",
      description:
        "Refund processed within 3-5 business days after we receive your return.",
      color: "from-green-500/20 to-emerald-500/20",
      iconColor: "text-green-500",
    },
  ];

  const benefits = [
    {
      icon: Clock,
      title: "30-Day Returns",
      description: "Hassle-free returns within 30 days",
    },
    {
      icon: Truck,
      title: "Free Return Shipping",
      description: "Prepaid labels for US orders",
    },
    {
      icon: RefreshCw,
      title: "Easy Exchanges",
      description: "Swap sizes or styles effortlessly",
    },
    {
      icon: Shield,
      title: "Secure Process",
      description: "Track your return every step",
    },
  ];

  const faqs = [
    {
      question: "How long do I have to return an item?",
      answer:
        "You have 30 days from the delivery date to initiate a return. Items must be unworn, unwashed, and in original condition with tags attached.",
    },
    {
      question: "How do I get my prepaid return label?",
      answer:
        "Once you submit a return request, we'll email you a prepaid shipping label within 24 hours. Simply print it and attach it to your package.",
    },
    {
      question: "When will I receive my refund?",
      answer:
        "Refunds are processed within 3-5 business days after we receive and inspect your return. The refund will be issued to your original payment method.",
    },
    {
      question: "Can I exchange an item instead of returning it?",
      answer:
        "Yes! We recommend returning your item and placing a new order to ensure you get your preferred item quickly. Return shipping is free for exchanges.",
    },
    {
      question: "What items cannot be returned?",
      answer:
        "Final sale items, gift cards, intimates, swimwear, and items that have been worn, washed, or damaged cannot be returned.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="relative py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="container mx-auto px-4 relative z-10"
        >
          <div className="max-w-3xl mx-auto text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6"
            >
              <RotateCcw className="w-4 h-4" />
              Hassle-Free Returns
            </motion.div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
              Easy Returns & Exchanges
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Not completely satisfied? No problem. Our 30-day return policy
              makes it simple to return or exchange items.
            </p>

            <Dialog
              open={returnDialogOpen}
              onOpenChange={(open) => {
                setReturnDialogOpen(open);
                if (!open) resetDialog();
              }}
            >
              <DialogTrigger asChild>
                <Button
                  size="lg"
                  className="h-14 px-8 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all group"
                >
                  Start a Return
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-2xl">
                    {formStep === 1 ? "Find Your Order" : "Select Return Items"}
                  </DialogTitle>
                  <DialogDescription>
                    {formStep === 1
                      ? "Enter your order details to see eligible items."
                      : `Order #${foundOrder?.order_number} - Select items to return.`}
                  </DialogDescription>
                </DialogHeader>

                <AnimatePresence mode="wait">
                  {formStep === 1 ? (
                    <motion.form
                      key="step1"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      onSubmit={handleValidateOrder}
                      className="space-y-5 mt-4"
                    >
                      <div className="space-y-2">
                        <Label htmlFor="orderNumber">Order Number</Label>
                        <Input
                          id="orderNumber"
                          placeholder="e.g., ORD-12345"
                          value={loginData.orderNumber}
                          onChange={(e) =>
                            setLoginData({
                              ...loginData,
                              orderNumber: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="your@email.com"
                          value={loginData.email}
                          onChange={(e) =>
                            setLoginData({
                              ...loginData,
                              email: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full h-12"
                        disabled={loading}
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Search className="w-4 h-4 mr-2" />
                        )}
                        {loading ? "Searching..." : "Find Order"}
                      </Button>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      onSubmit={handleSubmitReturn}
                      className="space-y-6 mt-4"
                    >
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                          Eligible Items
                        </p>
                        {foundOrder?.order_items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex gap-4 p-3 rounded-xl border bg-muted/30 hover:bg-muted/50 transition-colors"
                          >
                            <Checkbox
                              id={`item-${item.id}`}
                              checked={!!selectedItems[item.id]}
                              onCheckedChange={() =>
                                toggleItemSelection(item.id, item.quantity)
                              }
                              className="mt-1"
                            />
                            <div className="flex-1 space-y-1">
                              <label
                                htmlFor={`item-${item.id}`}
                                className="text-sm font-bold block cursor-pointer"
                              >
                                {item.product_name}
                              </label>
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">
                                  {item.size && `Size: ${item.size}`}{" "}
                                  {item.color && `| Color: ${item.color}`}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-medium">
                                    Qty:
                                  </span>
                                  <Input
                                    type="number"
                                    min="1"
                                    max={item.quantity}
                                    value={selectedItems[item.id] || 1}
                                    onChange={(e) =>
                                      updateItemQty(
                                        item.id,
                                        parseInt(e.target.value, 10),
                                        item.quantity,
                                      )
                                    }
                                    className="w-16 h-8 text-xs text-center"
                                    disabled={!selectedItems[item.id]}
                                  />
                                  <span className="text-xs text-muted-foreground">
                                    of {item.quantity}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-4 pt-4 border-t">
                        <div className="space-y-2">
                          <Label htmlFor="reason">Reason for Return</Label>
                          <Select
                            value={returnDetails.reason}
                            onValueChange={(value) =>
                              setReturnDetails({
                                ...returnDetails,
                                reason: value,
                              })
                            }
                          >
                            <SelectTrigger id="reason">
                              <SelectValue placeholder="Select a reason" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="wrong-size">
                                Wrong Size
                              </SelectItem>
                              <SelectItem value="not-as-expected">
                                Not as Expected
                              </SelectItem>
                              <SelectItem value="defective">
                                Defective/Damaged
                              </SelectItem>
                              <SelectItem value="wrong-item">
                                Received Wrong Item
                              </SelectItem>
                              <SelectItem value="changed-mind">
                                Changed My Mind
                              </SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="description">
                            Additional Details (Optional)
                          </Label>
                          <Textarea
                            id="description"
                            placeholder="Tell us more about your return..."
                            value={returnDetails.description}
                            onChange={(e) =>
                              setReturnDetails({
                                ...returnDetails,
                                description: e.target.value,
                              })
                            }
                            rows={3}
                          />
                        </div>
                      </div>

                      <div className="flex gap-3 pt-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="flex-1 h-12"
                          onClick={() => setFormStep(1)}
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Back
                        </Button>
                        <Button
                          type="submit"
                          className="flex-2 h-12 px-8"
                          disabled={loading}
                        >
                          {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <RotateCcw className="w-4 h-4 mr-2" />
                          )}
                          {loading ? "Submitting..." : "Submit Request"}
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>
      </section>

      {/* Benefits Bar */}
      <section className="border-y bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
            {benefits.map((benefit, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="py-6 md:py-8 px-4 md:px-6 text-center"
              >
                <benefit.icon className="w-6 h-6 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold text-sm md:text-base mb-1">
                  {benefit.title}
                </h3>
                <p className="text-xs md:text-sm text-muted-foreground">
                  {benefit.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How Returns Work
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our simple 4-step process makes returning items quick and
              painless.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="relative"
              >
                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-16 left-[60%] w-full h-[2px] bg-gradient-to-r from-border to-transparent" />
                )}
                <Card className="p-6 h-full border-border/50 hover:border-primary/30 hover:shadow-lg transition-all duration-300 group">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}
                  >
                    <step.icon className={`w-7 h-7 ${step.iconColor}`} />
                  </div>
                  <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold mb-3">
                    {idx + 1}
                  </div>
                  <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {step.description}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Return Policy Details */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Return Policy
              </h2>
              <p className="text-muted-foreground">
                Everything you need to know about our return process.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <Card className="p-6 h-full border-green-500/20 bg-green-500/5">
                  <div className="flex items-center gap-3 mb-4">
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                    <h3 className="text-xl font-bold">Eligible for Return</h3>
                  </div>
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      Items returned within 30 days of delivery
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      Unworn, unwashed products in original condition
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      All original tags still attached
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      Items in original packaging
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                      Defective or incorrectly shipped items
                    </li>
                  </ul>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <Card className="p-6 h-full border-destructive/20 bg-destructive/5">
                  <div className="flex items-center gap-3 mb-4">
                    <AlertCircle className="w-6 h-6 text-destructive" />
                    <h3 className="text-xl font-bold">Non-Returnable Items</h3>
                  </div>
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      Final sale items marked at checkout
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      Gift cards and store credit
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      Intimates and swimwear (hygiene policy)
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      Items showing signs of wear or damage
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                      Items without original tags
                    </li>
                  </ul>
                </Card>
              </motion.div>
            </div>

            {/* Additional Info Cards */}
            <div className="grid md:grid-cols-3 gap-6 mt-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                <Card className="p-5 text-center h-full">
                  <Gift className="w-8 h-8 mx-auto mb-3 text-primary" />
                  <h4 className="font-semibold mb-2">Free Exchanges</h4>
                  <p className="text-sm text-muted-foreground">
                    Return shipping is free when exchanging for a different size
                    or color.
                  </p>
                </Card>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
              >
                <Card className="p-5 text-center h-full">
                  <CreditCard className="w-8 h-8 mx-auto mb-3 text-primary" />
                  <h4 className="font-semibold mb-2">Refund Method</h4>
                  <p className="text-sm text-muted-foreground">
                    Refunds issued to original payment method. Shipping costs
                    are non-refundable.
                  </p>
                </Card>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
              >
                <Card className="p-5 text-center h-full">
                  <Truck className="w-8 h-8 mx-auto mb-3 text-primary" />
                  <h4 className="font-semibold mb-2">International Returns</h4>
                  <p className="text-sm text-muted-foreground">
                    International customers are responsible for return shipping
                    costs.
                  </p>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <HelpCircle className="w-4 h-4" />
              Frequently Asked Questions
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Got Questions?
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Find quick answers to common questions about our return process.
            </p>
          </motion.div>

          <div className="max-w-3xl mx-auto space-y-4">
            {faqs.map((faq, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="p-6 hover:shadow-md transition-shadow">
                  <h4 className="font-semibold mb-2 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    {faq.question}
                  </h4>
                  <p className="text-sm text-muted-foreground pl-9">
                    {faq.answer}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto text-center"
          >
            <MessageSquare className="w-12 h-12 mx-auto mb-6 text-primary" />
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Still Need Help?
            </h2>
            <p className="text-muted-foreground mb-8">
              Our customer service team is available to assist with any
              questions about your return or exchange.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="outline" className="h-12" asChild>
                <Link to="/contact">Contact Support</Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12" asChild>
                <Link to="/faq">View Full FAQ</Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12" asChild>
                <Link to="/track-order">Track Order</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Returns;
