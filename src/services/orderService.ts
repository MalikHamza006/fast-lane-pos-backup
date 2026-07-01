import { supabase } from "@/integrations/supabase/client";

export interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  special_instructions?: string;
  menu_item_id?: string;
  combo_id?: string;
}

export interface PlaceOrderData {
  items: OrderItem[];
  order_type: 'dine-in' | 'takeaway' | 'delivery' | 'drive_thru';
  table_number?: string;
  customer_name?: string;
  customer_phone?: string;
  branch_id: string;
  special_instructions?: string;
}

export interface VerifyOrderData {
  orderId: string;
  cashierId: string;
  payment_method: 'cash' | 'card' | 'online';
  payment_status: 'paid' | 'pending';
}

export const orderService = {
  // Customer places order (goes to POS)
  async placeOrder(orderData: PlaceOrderData) {
    try {
      const total = orderData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const tax = total * 0.16; // 16% tax
      
      const { data: lastOrder } = await supabase
        .from('orders')
        .select('order_number')
        .order('order_number', { ascending: false })
        .limit(1);

      const nextOrderNumber = (lastOrder?.[0]?.order_number || 0) + 1;

      const orderTypeMap: Record<string, string> = {
        'dine-in': 'dine_in',
        'takeaway': 'takeaway',
        'drive_thru': 'drive_thru',
        'delivery': 'delivery'
      };

      const dbOrderType = orderTypeMap[orderData.order_type] || orderData.order_type;

      // Order goes to POS with 'pending' status - Complete order data
      const orderInsertData: any = {
        order_number: nextOrderNumber,
        order_type: dbOrderType,
        status: 'pending', // Not sent to KDS yet
        pos_status: 'pending', // Waiting for cashier verification
        payment_status: 'pending',
        total_amount: total,
        tax_amount: tax,
        branch_id: orderData.branch_id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Add optional fields
      if (orderData.customer_name) {
        orderInsertData.customer_name = orderData.customer_name;
      }
      if (orderData.customer_phone) {
        orderInsertData.customer_phone = orderData.customer_phone;
      }
      if (orderData.table_number) {
        orderInsertData.table_number = orderData.table_number;
      }
      if (orderData.special_instructions) {
        orderInsertData.special_instructions = orderData.special_instructions;
      }

      console.log('Inserting order with data:', orderInsertData);

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderInsertData)
        .select()
        .single();

      if (orderError) {
        console.error('Order insertion error:', orderError);
        throw new Error(orderError.message);
      }

      const orderItems = orderData.items.map(item => ({
        order_id: order.id,
        menu_item_id: item.menu_item_id || null,
        combo_id: item.combo_id || null,
        quantity: item.quantity,
        unit_price: item.price,
        subtotal: item.price * item.quantity,
        special_instructions: item.special_instructions || null,
        kds_status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)
        .select();

      if (itemsError) {
        console.error('Order items insertion error:', itemsError);
        await supabase.from('orders').delete().eq('id', order.id);
        throw new Error(itemsError.message);
      }

      // Notify POS about new order
      try {
        const channel = supabase.channel('pos-realtime');
        await channel.send({
          type: 'broadcast',
          event: 'new-order',
          payload: { 
            orderId: order.id,
            orderNumber: order.order_number,
            timestamp: new Date().toISOString()
          },
        });
        console.log('✅ Broadcast sent to POS for order:', order.id);
      } catch (broadcastError) {
        console.error('Error sending broadcast to POS:', broadcastError);
      }

      return {
        success: true,
        order: {
          ...order,
          items: itemsData,
        },
      };
    } catch (error) {
      console.error('❌ Error placing order:', error);
      throw error;
    }
  },

  // Cashier verifies order and sends to KDS
  async verifyAndSendToKDS(verifyData: VerifyOrderData) {
    try {
      // First, verify the order exists and is in the right state
      const { data: order, error: fetchError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', verifyData.orderId)
        .single();

      if (fetchError) {
        throw new Error('Order not found');
      }

      if (order.pos_status !== 'pending') {
        throw new Error('Order has already been processed');
      }

      // Update order with cashier verification
      const { data: updatedOrder, error: updateError } = await supabase
        .from('orders')
        .update({
          cashier_id: verifyData.cashierId,
          payment_method: verifyData.payment_method,
          payment_status: verifyData.payment_status,
          pos_status: 'verified',
          cashier_verified_at: new Date().toISOString(),
          status: 'pending', // Now ready for KDS
          updated_at: new Date().toISOString(),
        })
        .eq('id', verifyData.orderId)
        .select()
        .single();

      if (updateError) {
        console.error('Error verifying order:', updateError);
        throw new Error(updateError.message);
      }

      // Notify KDS about the verified order
      try {
        const channel = supabase.channel('kds-realtime');
        await channel.send({
          type: 'broadcast',
          event: 'order-verified',
          payload: { 
            orderId: verifyData.orderId,
            orderNumber: updatedOrder.order_number,
            timestamp: new Date().toISOString()
          },
        });
        console.log('✅ Broadcast sent to KDS for verified order:', verifyData.orderId);
      } catch (broadcastError) {
        console.error('Error sending broadcast to KDS:', broadcastError);
      }

      return {
        success: true,
        order: updatedOrder,
      };
    } catch (error) {
      console.error('❌ Error verifying order:', error);
      throw error;
    }
  },

  // Get pending orders for POS
  async getPOSPendingOrders(branchId?: string) {
    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            menu_items (name),
            combos (name)
          )
        `)
        .eq('pos_status', 'pending')
        .order('created_at', { ascending: true });

      if (branchId) {
        query = query.eq('branch_id', branchId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching POS orders:', error);
      throw error;
    }
  },

  async getBranchId() {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('id')
        .eq('active', true)
        .limit(1);

      if (error) throw error;
      return data?.[0]?.id || null;
    } catch (error) {
      console.error('Error fetching branch:', error);
      return null;
    }
  },
};