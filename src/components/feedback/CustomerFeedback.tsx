import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Star, Send } from "lucide-react";
import { z } from "zod";

const feedbackSchema = z.object({
  rating: z.number().min(1, "Overall rating is required").max(5),
  comment: z.string().max(1000, "Comment must be less than 1000 characters").optional(),
});

interface CustomerFeedbackProps {
  orderId: string;
  customerId?: string;
  onComplete?: () => void;
}

export function CustomerFeedback({ orderId, customerId, onComplete }: CustomerFeedbackProps) {
  const [rating, setRating] = useState(0);
  const [foodRating, setFoodRating] = useState(0);
  const [serviceRating, setServiceRating] = useState(0);
  const [ambianceRating, setAmbianceRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submitFeedbackMutation = useMutation({
    mutationFn: async () => {
      // Validate feedback input
      const validationResult = feedbackSchema.safeParse({
        rating,
        comment: comment.trim(),
      });

      if (!validationResult.success) {
        const errors = validationResult.error.errors.map(e => e.message).join(", ");
        throw new Error(errors);
      }

      // Check rate limit (5 submissions per 10 minutes per order)
      const identifier = `feedback_${orderId}`;
      const { data: canProceed } = await supabase.rpc('check_rate_limit' as any, {
        _identifier: identifier,
        _action: 'submit_feedback',
        _max_attempts: 5,
        _window_minutes: 10
      });

      if (!canProceed) {
        throw new Error("Too many submissions. Please wait a few minutes before trying again.");
      }

      const { error } = await supabase.from("customer_feedback").insert({
        order_id: orderId,
        customer_id: customerId,
        rating,
        food_rating: foodRating || null,
        service_rating: serviceRating || null,
        ambiance_rating: ambianceRating || null,
        comment: comment || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Thank you for your feedback!");
      setSubmitted(true);
      onComplete?.();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to submit feedback");
    },
  });

  const RatingStars = ({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) => (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <Star
              className={`h-8 w-8 ${
                star <= value ? "fill-secondary text-secondary" : "text-muted-foreground"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  if (submitted) {
    return (
      <Card className="bg-gradient-to-br from-success/10 to-success/5">
        <CardContent className="pt-12 pb-12 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h3 className="text-2xl font-bold text-success mb-2">Thank You!</h3>
          <p className="text-muted-foreground">Your feedback helps us improve our service</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rate Your Experience</CardTitle>
        <CardDescription>Help us serve you better by sharing your feedback</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <RatingStars value={rating} onChange={setRating} label="Overall Experience *" />
        
        <div className="grid md:grid-cols-3 gap-4">
          <RatingStars value={foodRating} onChange={setFoodRating} label="Food Quality" />
          <RatingStars value={serviceRating} onChange={setServiceRating} label="Service" />
          <RatingStars value={ambianceRating} onChange={setAmbianceRating} label="Ambiance" />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Comments (Optional)</label>
          <Textarea
            placeholder="Tell us more about your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            className="resize-none"
          />
        </div>

        <Button
          onClick={() => submitFeedbackMutation.mutate()}
          disabled={rating === 0 || submitFeedbackMutation.isPending}
          className="w-full"
          size="lg"
        >
          <Send className="mr-2 h-4 w-4" />
          Submit Feedback
        </Button>
      </CardContent>
    </Card>
  );
}
