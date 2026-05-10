package com.example.subscriptiontracker.data.repository

import com.example.subscriptiontracker.data.dao.SubscriptionDao
import com.example.subscriptiontracker.data.model.Subscription
import kotlinx.coroutines.flow.Flow
import javax.inject.Inject // Used here conceptually, even if we don't use a DI framework yet

class SubscriptionRepository(private val subscriptionDao: SubscriptionDao) {

    // Exposes the list of all subscriptions as a Flow to be observed by the ViewModel
    val allSubscriptions: Flow<List<Subscription>> = subscriptionDao.getAllSubscriptions()

    suspend fun insert(subscription: Subscription): Long {
        return subscriptionDao.insert(subscription)
    }

    suspend fun update(subscription: Subscription) {
        subscriptionDao.update(subscription)
    }

    suspend fun delete(subscription: Subscription) {
        subscriptionDao.delete(subscription)
    }
}