import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Star, MessageSquare, TrendingUp } from "lucide-react";
import { format } from "date-fns";

export function FeedbackDashboard() {
  const { data: feedback = [] } = useQuery({
    queryKey: ["customer-feedback"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customer_feedback")
        .select(`
          *,
          orders (order_number, order_type),
          customers (name, phone)
        `)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    },
  });

  const avgRating = feedback.length > 0
    ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
    : 0;

  const avgFoodRating = feedback.filter(f => f.food_rating).length > 0
    ? feedback.filter(f => f.food_rating).reduce((sum, f) => sum + (f.food_rating || 0), 0) / 
      feedback.filter(f => f.food_rating).length
    : 0;

  const avgServiceRating = feedback.filter(f => f.service_rating).length > 0
    ? feedback.filter(f => f.service_rating).reduce((sum, f) => sum + (f.service_rating || 0), 0) / 
      feedback.filter(f => f.service_rating).length
    : 0;

  const getRatingBadge = (rating: number) => {
    if (rating >= 4.5) return <Badge className="bg-success">Excellent</Badge>;
    if (rating >= 3.5) return <Badge className="bg-warning">Good</Badge>;
    if (rating >= 2.5) return <Badge variant="secondary">Average</Badge>;
    return <Badge variant="destructive">Poor</Badge>;
  };

  const renderStars = (rating: number) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating ? "fill-secondary text-secondary" : "text-muted-foreground"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              <div className="text-2xl font-bold">{feedback.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Total Feedback</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-secondary/10 to-secondary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Star className="h-5 w-5 text-secondary" />
              <div className="text-2xl font-bold">{avgRating.toFixed(1)}</div>
            </div>
            <div className="text-sm text-muted-foreground">Avg Overall Rating</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              <div className="text-2xl font-bold">{avgFoodRating.toFixed(1)}</div>
            </div>
            <div className="text-sm text-muted-foreground">Avg Food Rating</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Star className="h-5 w-5 text-success" />
              <div className="text-2xl font-bold">{avgServiceRating.toFixed(1)}</div>
            </div>
            <div className="text-sm text-muted-foreground">Avg Service Rating</div>
          </CardContent>
        </Card>
      </div>

      {/* Feedback Table */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Feedback</CardTitle>
          <CardDescription>Recent customer reviews and ratings</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Overall</TableHead>
                <TableHead>Food</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Ambiance</TableHead>
                <TableHead>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedback.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>{format(new Date(item.created_at), "MMM dd, yyyy")}</TableCell>
                  <TableCell>
                    <div className="font-medium">#{item.orders?.order_number}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {item.orders?.order_type.replace("_", " ")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{item.customers?.name || "Guest"}</div>
                    {item.customers?.phone && (
                      <div className="text-xs text-muted-foreground">{item.customers.phone}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {renderStars(item.rating)}
                    <div className="text-xs mt-1">{getRatingBadge(item.rating)}</div>
                  </TableCell>
                  <TableCell>
                    {item.food_rating ? renderStars(item.food_rating) : <span className="text-muted-foreground">-</span>}
                  </TableCell>
                  <TableCell>
                    {item.service_rating ? renderStars(item.service_rating) : <span className="text-muted-foreground">-</span>}
                  </TableCell>
                  <TableCell>
                    {item.ambiance_rating ? renderStars(item.ambiance_rating) : <span className="text-muted-foreground">-</span>}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    {item.comment ? (
                      <p className="text-sm truncate">{item.comment}</p>
                    ) : (
                      <span className="text-muted-foreground text-sm">No comment</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {feedback.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No feedback received yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
