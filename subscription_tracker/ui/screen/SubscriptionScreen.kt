package com.example.subscriptiontracker.ui.screen

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.subscriptiontracker.data.model.Subscription
import com.example.subscriptiontracker.ui.viewmodel.SubscriptionViewModel

@Composable
fun SubscriptionScreen(viewModel: SubscriptionViewModel) {
    val uiState by viewModel.uiState.collectAsState()
    var showAddDialog by androidx.compose.runtime.mutableStateOf(false)
    
    Scaffold(
        topBar = { 
            TopAppBar(title = { Text("Subscription Tracker") }) 
        },
        floatingActionButton = {
            FloatingActionButton(onClick = { showAddDialog = true }) {
                Text("+")
            }
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).fillMaxSize()) {
            // --- Total Cost Summary ---
            CostSummary(monthlyTotal = uiState.totalMonthlyCost, yearlyTotal = uiState.totalYearlyCost)
            
            Divider()

            // --- Subscription List ---
            if (uiState.subscriptions.isEmpty()) {
                Text("No subscriptions added yet!", modifier = Modifier.padding(16.dp))
            } else {
                LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(uiState.subscriptions, key = { it.id }) { subscription ->
                        SubscriptionItem(subscription = subscription, onRemoveClick = { 
                            viewModel.deleteSubscription(subscription) 
                        })
                    }
                }
            }
        }
    }

    // --- Add Subscription Dialog ---
    if (showAddDialog) {
        AddSubscriptionDialog(
            onDismissRequest = { showAddDialog = false },
            onSave = { name, monthlyCost, yearlyCost ->
                val newSub = Subscription(name = name, monthlyCost = monthlyCost, yearlyCost = yearlyCost?.toDoubleOrNull())
                viewModel.addSubscription(newSub)
                showAddDialog = false
            }
        )
    }
}

@Composable
fun CostSummary(monthlyTotal: Double, yearlyTotal: Double) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Text("Monthly Cost Summary", style = MaterialTheme.typography.headlineSmall)
            Spacer(Modifier.height(8.dp))
            Text("Total Monthly: $${"%.2f".format(monthlyTotal)}", 
                 style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(4.dp))
            Text("Total Yearly: $${"%.2f".format(yearlyTotal)}", 
                 style = MaterialTheme.typography.titleMedium)
        }
    }
}

@Composable
fun SubscriptionItem(subscription: Subscription, onRemoveClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column {
            Text(subscription.name, style = MaterialTheme.typography.titleMedium)
            Text("Monthly: $${"%.2f".format(subscription.monthlyCost)}", 
                 style = MaterialTheme.typography.bodySmall)
            if (subscription.yearlyCost != null && subscription.yearlyCost > 0) {
                Text("Yearly: $${"%.2f".format(subscription.yearlyCost!!)}", 
                     style = MaterialTheme.typography.bodySmall)
            }
        }
        IconButton(onClick = onRemoveClick) {
            Icon(Icons.Filled.Delete, contentDescription = "Remove Subscription")
        }
    }
}


// Simple Add Dialog Composable (simplified for brevity)
@Composable
fun AddSubscriptionDialog(onDismissRequest: () -> Unit, onSave: (name: String, monthlyCost: Double, yearlyCost: Double?) -> Unit) {
    var name by androidx.compose.runtime.mutableStateOf("")
    var monthlyCostText by androidx.compose.runtime.mutableStateOf("")
    var yearlyCostText by androidx.compose.runtime.mutableStateOf("")

    AlertDialog(
        onDismissRequest = onDismissRequest,
        title = { Text("Add New Subscription") },
        text = {
            Column {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") })
                Spacer(Modifier.height(16.dp))

                Text("Monthly Cost ($)", style = MaterialTheme.typography.bodyMedium)
                OutlinedTextField(value = monthlyCostText, onValueChange = { monthlyCostText = it.replace(",", "") }, label = { Text("") }, keyboardOptions = androidx.compose.ui.text.input.KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.NumberDecimal))
                Spacer(Modifier.height(16.dp))

                Text("Yearly Cost ($)", style = MaterialTheme.typography.bodyMedium)
                OutlinedTextField(value = yearlyCostText, onValueChange = { yearlyCostText = it.replace(",", "") }, label = { Text("") }, keyboardOptions = androidx.compose.ui.text.input.KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.NumberDecimal))
            }
        },
        confirmButton = {
            Button(onClick = { 
                val monthlyCost = monthlyCostText.toDoubleOrNull() ?: 0.0
                val yearlyCost = yearlyCostText.toDoubleOrNull() // Nullable save
                if (name.isNotEmpty() && monthlyCost > 0) {
                    onSave(name, monthlyCost, yearlyCost)
                }
            }) { Text("Add") }
        },
        dismissButton = {
            TextButton(onClick = onDismissRequest) { Text("Cancel") }
        }
    )
}