import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { API_BASE_URL } from '../api/client';
import { typography } from '../styles/typography';
import { colors } from '../styles/colors';
import { io, Socket } from 'socket.io-client';
import { Bell } from 'lucide-react-native';

const getSocketUrl = () => {
    if (__DEV__) return API_BASE_URL;
    return 'https://api.yourdomain.com';
};

export const socket: Socket = io(getSocketUrl(), {
    autoConnect: false,
});

export const NotificationManager = () => {
    const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
    const [notification, setNotification] = useState<{ title: string, message: string } | null>(null);
    const [fadeAnim] = useState(new Animated.Value(0));

    useEffect(() => {
        const IS_OFFLINE_DEMO = true;
        if (isAuthenticated && user?.outlet && !IS_OFFLINE_DEMO) {
            socket.connect();

            socket.on('connect', () => {
                console.log('Socket connected');
                const outletId = typeof user.outlet === 'object' ? user.outlet._id : user.outlet;
                socket.emit('joinOutlet', outletId);
                if (user.role) {
                    socket.emit('joinRole', { outletId, role: user.role });
                }
            });

            socket.on('newOrder', (order) => {
                showNotification('New Order', `Order #${(order as any)._id?.slice(-5).toUpperCase()} has been placed.`);
            });

            socket.on('orderReady', (order) => {
                showNotification('Order Ready', `Order #${order._id?.slice(-5).toUpperCase()} is ready to serve!`);
            });

            socket.on('paymentPending', (order) => {
                showNotification('Payment Pending', `Order #${order._id?.slice(-5).toUpperCase()} has been served. Payment pending.`);
            });

            socket.on('lowStockAlert', (product) => {
                showNotification('Low Stock Alert', `${product.name} is running low on stock.`);
            });

            socket.on('roomBillUpdated', (res) => {
                showNotification('Room Bill Updated', `Room ${res.room?.roomNo || ''} bill updated successfully.`);
            });

            return () => {
                socket.off('connect');
                socket.off('newOrder');
                socket.off('orderReady');
                socket.off('paymentPending');
                socket.off('lowStockAlert');
                socket.off('roomBillUpdated');
                socket.disconnect();
            };
        }
    }, [isAuthenticated, user]);

    const showNotification = (title: string, message: string) => {
        setNotification({ title, message });
        Animated.sequence([
            Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.delay(3000),
            Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true })
        ]).start(() => setNotification(null));
    };

    if (!notification) return null;

    return (
        <Animated.View style={[styles.container, { opacity: fadeAnim, backgroundColor: colors.toastBackground, shadowColor: colors.shadow }]} pointerEvents="none">
            <View style={[styles.iconBox, { backgroundColor: colors.primary }]}>
                <Bell size={20} color={colors.white} />
            </View>
            <View style={styles.content}>
                <Text style={[styles.title, { color: colors.text }]}>{notification.title}</Text>
                <Text style={[styles.message, { color: colors.subtext }]}>{notification.message}</Text>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
        zIndex: 9999,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    content: {
        flex: 1,
    },
    title: {
        ...typography.h4,
        color: colors.text,
        marginBottom: 2,
    },
    message: {
        ...typography.caption,
        color: colors.subtext,
    }
});
